import { useState } from "react";
import { Check, Sparkles } from "lucide-react";
import MagneticButton from "./MagneticButton";

const PLANS = [
  {
    id: "free",
    name: "FREE",
    price: 0,
    tagline: "Try AYNX with no commitment",
    features: [
      "Limited AI editing",
      "Limited voice generation",
      "720p exports",
      "Watermark",
      "3 exports per month",
      "Basic templates",
      "Standard processing",
    ],
    cta: "Get Started Free",
  },
  {
    id: "pro",
    name: "PRO",
    price: 9.99,
    badge: "MOST POPULAR",
    tagline: "For regular creators",
    features: [
      "More AI editing usage",
      "More voice generation",
      "1080p exports",
      "No watermark",
      "More exports per month",
      "Premium templates",
      "Faster processing",
      "Advanced editing features",
    ],
    cta: "Upgrade to Pro",
  },
  {
    id: "creator",
    name: "CREATOR",
    price: 19.99,
    badge: "BEST VALUE",
    tagline: "Best for creators and agencies",
    features: [
      "High AI usage limits",
      "High voice generation limits",
      "1080p / higher-quality exports",
      "No watermark",
      "Long-form video support",
      "Priority processing",
      "Advanced AI tools",
      "More storage",
    ],
    cta: "Upgrade to Creator",
  },
  {
    id: "business",
    name: "BUSINESS",
    price: 49,
    tagline: "Team and commercial workflows",
    features: [
      "Very high usage limits",
      "Team features",
      "Shared workspace",
      "Commercial workflows",
      "Priority processing",
      "Large storage allowance",
      "Priority support",
    ],
    cta: "Contact Sales",
  },
];

const YEARLY_DISCOUNT = 0.2;

function displayPrice(plan, yearly) {
  if (plan.price === 0) return "0";
  const monthly = yearly ? plan.price * (1 - YEARLY_DISCOUNT) : plan.price;
  return monthly.toFixed(2).replace(/\.00$/, "");
}

export default function PricingSection({ onEnter }) {
  const [yearly, setYearly] = useState(false);
  const [comingSoonId, setComingSoonId] = useState(null);

  function handleCta(plan) {
    if (plan.id === "free") {
      onEnter?.();
      return;
    }
    setComingSoonId((current) => (current === plan.id ? null : plan.id));
  }

  return (
    <section id="lp-pricing" className="lp-section lp-pricing">
      <div className="lp-section__heading lp-section__heading--centered" data-reveal>
        <span className="lp-eyebrow">PRICING</span>
        <h2>
          SIMPLE PLANS,
          <br />
          <span className="lp-gradient-text">REAL PRICING.</span>
        </h2>
        <p className="lp-pricing__lede">
          Start free. Upgrade when you need higher limits, no watermark, or team features. Paid
          plans are launching soon - billing isn't live yet.
        </p>

        <div className="lp-pricing__toggle" role="group" aria-label="Billing period">
          <button
            type="button"
            className={!yearly ? "is-active" : ""}
            onClick={() => setYearly(false)}
          >
            Monthly
          </button>
          <button
            type="button"
            className={yearly ? "is-active" : ""}
            onClick={() => setYearly(true)}
          >
            Yearly <span className="lp-pricing__save">Save 20%</span>
          </button>
        </div>
      </div>

      <div className="lp-pricing__grid">
        {PLANS.map((plan, index) => (
          <article
            className={`lp-plan ${plan.badge ? "lp-plan--highlight" : ""}`}
            key={plan.id}
            data-reveal
            style={{ transitionDelay: `${index * 60}ms` }}
          >
            {plan.badge && (
              <span className="lp-plan__badge">
                <Sparkles size={11} /> {plan.badge}
              </span>
            )}

            <h3>{plan.name}</h3>
            <p className="lp-plan__tagline">{plan.tagline}</p>

            <div className="lp-plan__price">
              <span>$</span>
              {displayPrice(plan, yearly)}
              <small>/mo{plan.price > 0 && yearly ? ", billed yearly" : ""}</small>
            </div>

            <ul className="lp-plan__features">
              {plan.features.map((feature) => (
                <li key={feature}>
                  <Check size={13} /> {feature}
                </li>
              ))}
            </ul>

            <MagneticButton
              variant={plan.badge ? "primary" : "secondary"}
              className="lp-plan__cta"
              onClick={() => handleCta(plan)}
            >
              {plan.cta}
            </MagneticButton>

            {comingSoonId === plan.id && (
              <p className="lp-plan__note">
                Billing isn't live yet - you're all set on Free for now.
              </p>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}
