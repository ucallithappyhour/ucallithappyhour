import { NextResponse } from "next/server";
import Stripe from "stripe";
import { getRegistrationPricing } from "../../../lib/registrationPricing";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const {
      registrationId,
      artistName,
      email,
      referredBy,
      referringAgent,
      expectedSetupFee
    } = body;

    if (!registrationId) {
      return NextResponse.json(
        { error: "Missing registration ID." },
        { status: 400 }
      );
    }

    const registrationIdString = String(registrationId);

    const hasArtistReferral =
      typeof referredBy === "string" && referredBy.trim() !== "";

    const hasAgentReferral =
      typeof referringAgent === "string" && referringAgent.trim() !== "";

    const { setupFee, setupAmount, discountType } = getRegistrationPricing(referredBy, referringAgent);

    if (expectedSetupFee !== undefined && expectedSetupFee !== setupFee) {
      return NextResponse.json(
        { error: `The current setup fee is $${setupFee}. Please refresh the page to review the price before continuing.` },
        { status: 409 }
      );
    }

    console.log("Creating checkout session for registration:", {
      registrationId: registrationIdString,
      artistName,
      email,
      referredBy,
      referringAgent,
      discountType,
      setupAmount
    });

    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      customer_email: email,

      line_items: [
        {
          price_data: {
            currency: "usd",
            product_data: {
              name:
                discountType === "christmas"
                  ? "U Call It Happy Hour Artist Setup - Christmas Special $74"
                  : discountType === "cyber_week"
                  ? "U Call It Happy Hour Artist Setup - Cyber Week $50 Offer"
                  : discountType === "agent"
                  ? "U Call It Happy Hour Artist Setup - Agent Referral Discount"
                  : discountType === "artist"
                  ? "U Call It Happy Hour Artist Setup - Artist Referral Discount"
                  : "U Call It Happy Hour Artist Setup",
              description:
                discountType === "christmas"
                  ? "Personalized artist page, QR starter kit, dashboard access, referral program, and fan engagement tools. Christmas $25 discount applied."
                  : discountType === "cyber_week"
                  ? "Personalized artist page, QR starter kit, dashboard access, referral program, and fan engagement tools. Cyber Week offer applied."
                  : discountType === "agent"
                  ? "Personalized artist page, QR starter kit, dashboard access, referral program, and fan engagement tools. Agent referral discount applied."
                  : discountType === "artist"
                  ? "Personalized artist page, QR starter kit, dashboard access, referral program, and fan engagement tools. Artist referral discount applied."
                  : "Personalized artist page, QR starter kit, dashboard access, referral program, and fan engagement tools."
            },
            unit_amount: setupAmount
          },
          quantity: 1
        }
      ],

      metadata: {
        registration_id: registrationIdString,
        registrationId: registrationIdString,
        artist_name: artistName || "",
        artistName: artistName || "",
        email: email || "",
        referred_by: referredBy || "",
        referredBy: referredBy || "",
        referring_agent: referringAgent || "",
        referringAgent: referringAgent || "",
        discount_type: discountType,
        setup_amount: String(setupAmount)
      },

      success_url:
        "https://www.ucallithappyhour.com/register/success?session_id={CHECKOUT_SESSION_ID}",

      cancel_url: hasAgentReferral
        ? `https://www.ucallithappyhour.com/register?agent=${encodeURIComponent(
            referringAgent
          )}`
        : hasArtistReferral
        ? `https://www.ucallithappyhour.com/register?ref=${encodeURIComponent(
            referredBy
          )}`
        : "https://www.ucallithappyhour.com/register"
    });

    return NextResponse.json({
      url: session.url
    });
  } catch (error) {
    console.error("Create checkout session error:", error);

    return NextResponse.json(
      {
        error: "Could not create checkout session."
      },
      {
        status: 500
      }
    );
  }
}
