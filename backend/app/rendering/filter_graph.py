"""Composable FFmpeg filter graph generation."""

from __future__ import annotations

from dataclasses import dataclass

from app.domain import EditSettings, TimelineOverlay, ZoomEvent


@dataclass(slots=True, frozen=True)
class FilterGraph:
    expression: str
    output_label: str = "final"


class FilterGraphBuilder:
    """Build a deterministic graph for canvas, zoom, captions, and output."""

    def build(
        self,
        settings: EditSettings,
        zoom_events: list[ZoomEvent],
        captions_filename: str | None = None,
        overlays: list[TimelineOverlay] | None = None,
        input_is_preformatted: bool = False,
    ) -> FilterGraph:
        parts: list[str] = []
        canvas = settings.canvas

        if input_is_preformatted:
            parts.append("[0:v]setsar=1[canvas]")
        elif canvas.blur_background:
            parts.extend(
                [
                    "[0:v]split=2[background][foreground]",
                    (
                        "[background]"
                        f"scale={canvas.width}:{canvas.height}:"
                        "force_original_aspect_ratio=increase,"
                        f"crop={canvas.width}:{canvas.height},"
                        f"boxblur={canvas.blur_strength}:{canvas.blur_power},"
                        "setsar=1[blurred]"
                    ),
                    (
                        "[foreground]"
                        f"scale={canvas.width}:{canvas.height}:"
                        "force_original_aspect_ratio=decrease,"
                        "setsar=1[main]"
                    ),
                    (
                        "[blurred][main]"
                        "overlay=(W-w)/2:(H-h)/2:shortest=1[canvas]"
                    ),
                ]
            )
        else:
            parts.append(
                "[0:v]"
                f"scale={canvas.width}:{canvas.height}:"
                "force_original_aspect_ratio=decrease,"
                f"pad={canvas.width}:{canvas.height}:"
                "(ow-iw)/2:(oh-ih)/2:"
                f"color={canvas.background_color},"
                "setsar=1[canvas]"
            )

        source = "canvas"
        if settings.zooms.enabled and zoom_events:
            source = self._append_zooms(
                parts,
                source,
                settings,
                zoom_events,
            )

        if overlays:
            source = self._append_overlays(parts, source, settings, overlays)

        if captions_filename and settings.captions.enabled:
            # Job artifact names contain only safe ASCII characters. Keeping the
            # filename relative and executing FFmpeg from the job workspace
            # avoids Windows drive-letter escaping problems.
            parts.append(
                f"[{source}]ass=filename='{captions_filename}'[captioned]"
            )
            source = "captioned"

        parts.append(
            f"[{source}]fps={canvas.fps},"
            f"format={settings.output.pixel_format}[final]"
        )
        return FilterGraph(expression=";\n".join(parts))

    @staticmethod
    def _append_overlays(
        parts: list[str],
        source: str,
        settings: EditSettings,
        overlays: list[TimelineOverlay],
    ) -> str:
        canvas_width = settings.canvas.width
        canvas_height = settings.canvas.height
        margin_x = max(12, round(canvas_width * 0.035))
        margin_y = max(12, round(canvas_height * 0.035))

        positions = {
            "top-left": (str(margin_x), str(margin_y)),
            "top": ("(W-w)/2", str(margin_y)),
            "top-right": (f"W-w-{margin_x}", str(margin_y)),
            "left": (str(margin_x), "(H-h)/2"),
            "center": ("(W-w)/2", "(H-h)/2"),
            "right": (f"W-w-{margin_x}", "(H-h)/2"),
            "bottom-left": (str(margin_x), f"H-h-{margin_y}"),
            "bottom": ("(W-w)/2", f"H-h-{margin_y}"),
            "bottom-right": (f"W-w-{margin_x}", f"H-h-{margin_y}"),
            "fullscreen": ("0", "0"),
        }

        current = source
        for index, overlay in enumerate(overlays):
            input_index = index + 2
            prepared = f"asset{index}"
            result = f"withasset{index}"
            if overlay.position == "fullscreen":
                scale = (
                    f"scale={canvas_width}:{canvas_height}:"
                    "force_original_aspect_ratio=increase,"
                    f"crop={canvas_width}:{canvas_height}"
                )
            else:
                target_width = max(
                    2,
                    int(round(canvas_width * overlay.width_percent / 100 / 2) * 2),
                )
                scale = f"scale={target_width}:-2:force_original_aspect_ratio=decrease"

            parts.append(
                f"[{input_index}:v]"
                f"trim=duration={overlay.duration:.3f},"
                f"setpts=PTS-STARTPTS+{overlay.start:.3f}/TB,"
                f"{scale},format=rgba,"
                f"colorchannelmixer=aa={overlay.opacity:.3f}"
                f"[{prepared}]"
            )
            x_value, y_value = positions[overlay.position]
            parts.append(
                f"[{current}][{prepared}]"
                f"overlay=x={x_value}:y={y_value}:"
                f"enable='between(t,{overlay.start:.3f},{overlay.end:.3f})':"
                f"eof_action=pass:shortest=0[{result}]"
            )
            current = result
        return current

    @staticmethod
    def _append_zooms(
        parts: list[str],
        source: str,
        settings: EditSettings,
        events: list[ZoomEvent],
    ) -> str:
        width = settings.canvas.width
        height = settings.canvas.height
        # All events in one parsed command use the same scale. A future planner
        # can split this into multiple overlays when per-event scales are added.
        scale = max(event.scale for event in events)
        zoom_width = int(round((width * scale) / 2) * 2)
        zoom_height = int(round((height * scale) / 2) * 2)
        enables = "+".join(
            f"between(t,{event.start:.3f},{event.end:.3f})"
            for event in events
        )

        parts.extend(
            [
                f"[{source}]split=2[normal][zoomsource]",
                (
                    "[zoomsource]"
                    f"scale={zoom_width}:{zoom_height},"
                    f"crop={width}:{height}:(iw-ow)/2:(ih-oh)/2"
                    "[zoomed]"
                ),
                (
                    "[normal][zoomed]"
                    f"overlay=0:0:enable='{enables}'[motion]"
                ),
            ]
        )
        return "motion"
