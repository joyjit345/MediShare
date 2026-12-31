import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "./portal/AuthContext";

import {
    ArrowRight,
    ArrowLeftRight,
    ShieldCheck,
    Pill,
    Package,
    Sparkles,
    Building2,
    BarChart3,
    Check,
    Menu,
    X,
    ChevronDown,
    HeartHandshake,
    ClipboardList,
    Ban,
    BrainCircuit,
    LayoutDashboard
} from "lucide-react";

// ==========================================
// MEDISHARE LOGO
// ==========================================

function Logo() {
    return (
        <Link
            to="/"
            className="inline-flex items-center gap-2"
        >
            <span className="flex items-center gap-1">
                <span className="h-5 w-3 -translate-y-1 rotate-[35deg] rounded-full bg-[#28956a]" />
                <span className="h-5 w-3 translate-y-1 rotate-[35deg] rounded-full bg-[#28956a]" />
            </span>

            <span className="text-xl font-semibold tracking-tight text-[#238b62]">
                MediShare
            </span>
        </Link>
    );
}

// ==========================================
// NAVIGATION DATA
// ==========================================

const navigation = [
    ["Home", "#home"],
    ["About", "#about"],
    ["Features", "#features"],
    ["How It Works", "#how-it-works"],
    ["FAQs", "#faqs"],
    ["Contact", "#contact"]
];

// ==========================================
// FEATURES DATA
// ==========================================

const features = [
    {
        title: "AI Demand Prediction",
        description:
            "Estimate future medicine requirements from historical demand data using Random Forest Regression.",
        icon: Sparkles,
        background: "bg-[#f4f0fc]",
        iconBackground: "bg-[#e9ddff]",
        iconColor: "text-purple-600",
        section: "ml"
    },
    {
        title: "Smart Medicine Matching",
        description:
            "Recommend potential medicine allocations using quantity compatibility and FIFO-based request prioritisation.",
        icon: Pill,
        background: "bg-[#effaf4]",
        iconBackground: "bg-[#d7f5e5]",
        iconColor: "text-emerald-700",
        section: "ml",
        adminOnly: true
    },
    {
        title: "Inventory Management",
        description:
            "Track medicine batches, quantities, expiry dates and review status in one place.",
        icon: Package,
        background: "bg-[#fffaec]",
        iconBackground: "bg-[#fff0c3]",
        iconColor: "text-amber-700",
        section: "inventory"
    },
    {
        title: "Organisation Verification",
        description:
            "Support a reviewed network of pharmacies, NGOs and healthcare organisations.",
        icon: ShieldCheck,
        background: "bg-[#eef8fc]",
        iconBackground: "bg-[#dceffc]",
        iconColor: "text-sky-700",
        section: "verification"
    },
    {
        title: "Transfer Tracking",
        description:
            "Maintain transparent records of approved demo transfers and inventory history.",
        icon: ArrowLeftRight,
        background: "bg-[#eefbf5]",
        iconBackground: "bg-[#d4f5e5]",
        iconColor: "text-emerald-700",
        section: "transfers"
    },
    {
        title: "Wastage Analytics",
        description:
            "Identify inventory requiring timely review using Decision Tree Classification.",
        icon: BarChart3,
        background: "bg-[#fcf0f3]",
        iconBackground: "bg-[#fbdce5]",
        iconColor: "text-pink-700",
        section: "ml"
    }
];

// ==========================================
// HOW IT WORKS DATA
// ==========================================

const steps = [
    {
        icon: Building2,
        title: "Register your organisation",
        description:
            "Create a donor or NGO account and submit your organisation details for verification."
    },
    {
        icon: Package,
        title: "List surplus inventory",
        description:
            "Verified donors can list synthetic medicine inventory and batch information."
    },
    {
        icon: ClipboardList,
        title: "Submit a request",
        description:
            "Verified NGOs can browse reviewed demo inventory and submit requests."
    },
    {
        icon: ShieldCheck,
        title: "Review and track",
        description:
            "Administrative review and simulated transfers are recorded transparently."
    }
];

// ==========================================
// FREQUENTLY ASKED QUESTIONS
// ==========================================

const faqs = [
    {
        question: "What is MediShare?",
        answer:
            "MediShare is an AI-powered medicine redistribution platform designed to connect organisations with surplus medicines to NGOs with documented healthcare needs, helping reduce medicine wastage and improve accessibility."
    },
    {
        question: "Is MediShare currently operational for real medicine donations?",
        answer:
            "MediShare is currently a hackathon prototype using synthetic data. Real-world operation would require regulatory compliance, professional validation and operational safeguards."
    },
    {
        question: "How does MediShare contribute to sustainability?",
        answer:
            "MediShare aims to reduce avoidable pharmaceutical wastage, improve inventory utilisation and support equitable healthcare resource distribution."
    },
    {
        question: "Which medicines can be redistributed?",
        answer:
            "Actual redistribution requires professional eligibility review and applicable regulatory compliance. Expired, recalled or otherwise ineligible medicines must not be redistributed."
    },
    {
        question: "Does AI approve transfers?",
        answer:
            "No. AI provides decision-support recommendations only. Medicine eligibility and real transfer approval require authorised professional review."
    },
    {
        question: "Is the platform live?",
        answer:
            "MediShare is currently a hackathon prototype. Registration and workflows are designed for synthetic demonstration data, not real medicine distribution."
    },
    {
        question: "How do I register my organisation?",
        answer:
            "Select Get Started, create a donor or NGO account, and submit an organisation verification application from your dashboard."
    },
    {
        question: "Which machine learning algorithms are used?",
        answer:
            "MediShare uses Random Forest Regression for demand forecasting, Decision Tree Classification for wastage prediction and K-Means Clustering for regional hotspot analysis. Smart matching uses a rule-based Quantity Fit and FIFO algorithm."
    },
    {
        question: "Are there separate dashboards?",
        answer:
            "Yes. MediShare provides role-specific workspaces for donors, NGOs and administrators. Each workspace displays the features and operations available to that role."
    }
];

// ==========================================
// ROLE-BASED FEATURE ROUTING
// ==========================================

function getFeatureRoute(feature, user) {
    if (!user) {
        return "/login";
    }

    if (feature.adminOnly && user.role !== "admin") {
        return null;
    }

    if (feature.section === "inventory") {
        return user.role === "ngo"
            ? "/dashboard/available"
            : "/dashboard/inventory";
    }

    return `/dashboard/${feature.section}`;
}

// ==========================================
// REUSABLE PRIMARY BUTTON
// ==========================================

function PrimaryLink({ to, children }) {
    const { user } = useAuth();

    const destination =
        user && (to === "/register" || to === "/login")
            ? "/dashboard"
            : to;

    return (
        <Link
            to={destination}
            className="inline-flex items-center justify-center gap-2 rounded-md bg-[#238b62] px-6 py-3 text-sm font-medium text-white transition hover:bg-[#176548]"
        >
            {user && to === "/register"
                ? "Open Dashboard"
                : children}

            <ArrowRight size={17} />
        </Link>
    );
}

// ==========================================
// NAVIGATION BAR
// ==========================================

function Navbar() {
    const { user } = useAuth();

    const [mobileMenu, setMobileMenu] =
        useState(false);

    return (
        <header className="sticky top-0 z-50 border-b border-emerald-100 bg-white/95 backdrop-blur">

            <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">

                <Logo />

                {/* Desktop Navigation */}

                <nav className="hidden items-center gap-6 lg:flex">

                    {navigation.map(([name, href]) => (
                        <a
                            key={name}
                            href={href}
                            className="text-sm text-slate-600 transition hover:text-[#238b62]"
                        >
                            {name}
                        </a>
                    ))}

                </nav>

                {/* Desktop Authentication Buttons */}

                <div className="hidden items-center gap-5 lg:flex">

                    {user ? (
                        <PrimaryLink to="/dashboard">
                            Dashboard
                        </PrimaryLink>
                    ) : (
                        <>
                            <Link
                                to="/login"
                                className="text-sm font-medium text-slate-700 hover:text-[#238b62]"
                            >
                                Login
                            </Link>

                            <PrimaryLink to="/register">
                                Get Started
                            </PrimaryLink>
                        </>
                    )}

                </div>

                {/* Mobile Menu Button */}

                <button
                    type="button"
                    aria-label="Toggle navigation"
                    aria-expanded={mobileMenu}
                    className="lg:hidden"
                    onClick={() =>
                        setMobileMenu((previous) => !previous)
                    }
                >
                    {mobileMenu ? <X /> : <Menu />}
                </button>

            </div>

            {/* Mobile Navigation */}

            {mobileMenu && (
                <div className="space-y-4 border-t border-emerald-100 bg-white px-6 py-5 lg:hidden">

                    {navigation.map(([name, href]) => (
                        <a
                            key={name}
                            href={href}
                            className="block text-sm text-slate-700 hover:text-[#238b62]"
                            onClick={() =>
                                setMobileMenu(false)
                            }
                        >
                            {name}
                        </a>
                    ))}

                    {user ? (
                        <Link
                            to="/dashboard"
                            onClick={() =>
                                setMobileMenu(false)
                            }
                            className="inline-flex items-center gap-2 rounded-md bg-[#238b62] px-6 py-3 text-sm font-medium text-white"
                        >
                            <LayoutDashboard size={17} />
                            Open Dashboard
                        </Link>
                    ) : (
                        <>
                            <Link
                                to="/login"
                                className="block text-sm font-medium text-[#238b62]"
                                onClick={() =>
                                    setMobileMenu(false)
                                }
                            >
                                Login
                            </Link>

                            <Link
                                to="/register"
                                onClick={() =>
                                    setMobileMenu(false)
                                }
                                className="inline-flex items-center gap-2 rounded-md bg-[#238b62] px-6 py-3 text-sm font-medium text-white"
                            >
                                Get Started
                                <ArrowRight size={17} />
                            </Link>
                        </>
                    )}

                </div>
            )}

        </header>
    );
}

// ==========================================
// DASHBOARD PREVIEW
// ==========================================

function DashboardPreview() {
    const stats = [
        {
            label: "Available medicines",
            value: "1,240",
            icon: Pill,
            color: "bg-[#eafaf1] text-[#238b62]"
        },
        {
            label: "Verified organisations",
            value: "38",
            icon: ShieldCheck,
            color: "bg-[#edf6fc] text-sky-700"
        },
        {
            label: "Pending requests",
            value: "17",
            icon: ClipboardList,
            color: "bg-[#fff9e8] text-amber-700"
        },
        {
            label: "Successful transfers",
            value: "212",
            icon: ArrowLeftRight,
            color: "bg-[#f3effc] text-purple-700"
        }
    ];

    const chartData = [
        ["Antibiotics", 65],
        ["Cardiac", 45],
        ["Diabetes", 80],
        ["Pain relief", 58],
        ["Respiratory", 72],
        ["Other", 37]
    ];

    return (
        <div className="rounded-3xl border border-white bg-white/95 p-6 shadow-lg shadow-emerald-900/5 md:p-8">

            <div className="mb-6 flex items-start justify-between gap-3">

                <div>
                    <p className="text-xs text-slate-500">
                        Network overview
                    </p>

                    <h2 className="mt-1 text-xl font-semibold text-slate-900">
                        MediShare dashboard
                    </h2>
                </div>

                <span className="rounded-md bg-amber-50 px-3 py-1 text-xs text-amber-700">
                    Demo data
                </span>

            </div>

            <div className="grid grid-cols-2 gap-3">

                {stats.map((stat) => (
                    <div
                        key={stat.label}
                        className={`rounded-xl p-4 ${stat.color}`}
                    >
                        <div className="flex justify-between gap-2">

                            <p className="text-xs text-slate-600">
                                {stat.label}
                            </p>

                            <stat.icon size={16} />

                        </div>

                        <p className="mt-3 text-2xl font-semibold text-slate-900">
                            {stat.value}
                        </p>

                    </div>
                ))}

            </div>

            {/* Illustrative Inventory Chart */}

            <div className="mt-7">

                <h3 className="text-sm font-medium text-slate-800">
                    Inventory by category
                </h3>

                <div className="mt-5 flex h-36 items-end justify-between gap-2">

                    {chartData.map(([label, value]) => (
                        <div
                            key={label}
                            className="flex h-full min-w-0 flex-1 flex-col justify-end"
                        >

                            <div className="flex h-28 items-end justify-center">

                                <div
                                    className="w-7 rounded-t-md bg-gradient-to-t from-[#238b62] to-[#9bdec0] sm:w-10"
                                    style={{
                                        height: value + "%"
                                    }}
                                />

                            </div>

                            <p className="mt-2 text-center text-[9px] text-slate-500">
                                {label}
                            </p>

                        </div>
                    ))}

                </div>

            </div>

            {/* Recent Activity */}

            <div className="mt-7 border-t border-slate-100 pt-5">

                <h3 className="mb-3 text-sm font-medium text-slate-800">
                    Recent activity
                </h3>

                {[
                    "Demo batch review completed",
                    "New demo request submitted",
                    "Simulated transfer approved"
                ].map((activity, index) => (
                    <div
                        key={activity}
                        className="mb-3 flex items-center gap-3 text-sm text-slate-600"
                    >

                        <span
                            className={`h-2 w-2 shrink-0 rounded-full ${
                                index === 0
                                    ? "bg-emerald-500"
                                    : index === 1
                                    ? "bg-sky-500"
                                    : "bg-amber-500"
                            }`}
                        />

                        {activity}

                    </div>
                ))}

            </div>

            <p className="mt-5 text-center text-[11px] text-slate-400">
                Illustrative demonstration only.
            </p>

        </div>
    );
}

// ==========================================
// HERO SECTION
// ==========================================

function Hero() {
    const { user } = useAuth();

    return (
        <section
            id="home"
            className="scroll-mt-24 bg-gradient-to-br from-[#b9efda] via-[#e8f9f0] to-[#eff6db]"
        >

            <div className="mx-auto grid max-w-7xl items-center gap-12 px-6 py-20 md:grid-cols-2 md:py-28">

                <div>

                    <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-white bg-white/70 px-3 py-2 text-xs font-medium text-emerald-800">

                        <ShieldCheck size={15} />

                        Smart Healthcare Redistribution Platform

                    </div>

                    <h1 className="max-w-xl text-5xl font-light leading-[1.12] tracking-[-0.055em] text-[#142c23] sm:text-6xl">

                        Making Essential Medicines Accessible to Everyone.

                    </h1>

                    <p className="mt-7 max-w-lg text-base leading-8 text-slate-600">

                        MediShare connects verified medicine donors with authorised
                        NGOs and healthcare organisations using demand prediction
                        and smart matching to coordinate eligible surplus resources.

                    </p>

                    <div className="mt-8 flex flex-wrap gap-3">

                        <PrimaryLink to="/register">
                            Get Started
                        </PrimaryLink>

                        <a
                            href="#features"
                            className="rounded-md border border-white bg-white/90 px-6 py-3 text-sm font-medium text-slate-700 transition hover:bg-white"
                        >
                            Explore Features
                        </a>

                        <Link
                            to={
                                user
                                    ? "/dashboard/ml"
                                    : "/login"
                            }
                            className="inline-flex items-center justify-center gap-2 rounded-md border border-emerald-200 bg-white px-6 py-3 text-sm font-medium text-[#238b62] transition hover:bg-emerald-50"
                        >
                            <BrainCircuit size={17} />
                            AI & ML Analytics
                        </Link>

                    </div>

                    <div className="mt-8 flex flex-wrap gap-x-5 gap-y-3 text-xs text-slate-600">

                        {[
                            "Verified organisations",
                            "Admin-reviewed demo transfers",
                            "Transparent records"
                        ].map((item) => (
                            <span
                                key={item}
                                className="flex items-center gap-2"
                            >
                                <Check
                                    size={15}
                                    className="text-[#238b62]"
                                />

                                {item}
                            </span>
                        ))}

                    </div>

                    <p className="mt-5 text-xs leading-5 text-slate-500">
                        Hackathon prototype. Synthetic demonstration data only.
                    </p>

                </div>

                <DashboardPreview />

            </div>

        </section>
    );
}

// ==========================================
// SAMPLE STATISTICS SECTION
// ==========================================

function Statistics() {
    const stats = [
        {
            value: "12,400",
            label: "Medicines available",
            icon: Pill,
            color: "bg-yellow-200 text-amber-800"
        },
        {
            value: "86",
            label: "Verified organisations",
            icon: Building2,
            color: "bg-sky-200 text-sky-800"
        },
        {
            value: "1,950",
            label: "Successful transfers",
            icon: ArrowLeftRight,
            color: "bg-pink-200 text-pink-800"
        },
        {
            value: "28%",
            label: "Illustrative wastage reduction",
            icon: BarChart3,
            color: "bg-purple-200 text-purple-800"
        }
    ];

    return (
        <section className="bg-[#d9f3e6] py-10">

            <div className="mx-auto grid max-w-7xl grid-cols-2 gap-7 px-6 md:grid-cols-4">

                {stats.map((stat) => (
                    <div
                        key={stat.label}
                        className="flex items-center gap-3"
                    >

                        <div className={`rounded-full p-3 ${stat.color}`}>

                            <stat.icon size={23} />

                        </div>

                        <div>

                            <p className="text-xl font-semibold text-slate-900">
                                {stat.value}
                            </p>

                            <p className="text-xs text-slate-600">
                                {stat.label}
                            </p>

                        </div>

                    </div>
                ))}

            </div>

            <p className="mt-6 px-6 text-center text-xs text-slate-500">
                Illustrative sample statistics, not real platform results.
            </p>

        </section>
    );
}

// ==========================================
// ABOUT SECTION
// ==========================================

function About() {
    return (
        <section
            id="about"
            className="scroll-mt-24 bg-white py-24"
        >

            <div className="mx-auto grid max-w-7xl items-center gap-16 px-6 md:grid-cols-2">

                <div className="relative flex min-h-80 items-center justify-center overflow-hidden rounded-3xl bg-gradient-to-br from-[#d1fae5] to-[#e0f2fe] p-10">

                    <div className="absolute left-5 top-8 flex items-center gap-3 rounded-xl bg-white p-4 shadow-sm sm:left-10">

                        <Building2
                            size={25}
                            className="text-sky-600"
                        />

                        <div>
                            <p className="text-sm font-medium">
                                Donor pharmacy
                            </p>

                            <p className="text-xs text-slate-500">
                                Lists surplus
                            </p>
                        </div>

                    </div>

                    <div className="rounded-full border border-emerald-200 p-4">

                        <div className="flex h-24 w-24 items-center justify-center rounded-full bg-[#238b62] text-white">

                            <HeartHandshake size={45} />

                        </div>

                    </div>

                    <div className="absolute bottom-8 right-5 flex items-center gap-3 rounded-xl bg-white p-4 shadow-sm sm:right-10">

                        <Building2
                            size={25}
                            className="text-amber-600"
                        />

                        <div>

                            <p className="text-sm font-medium">
                                Partner NGO
                            </p>

                            <p className="text-xs text-slate-500">
                                Submits requests
                            </p>

                        </div>

                    </div>

                </div>

                <div>

                    <span className="rounded-full bg-emerald-50 px-4 py-2 text-xs font-medium text-[#238b62]">
                        About Us
                    </span>

                    <h2 className="mt-6 text-4xl font-light leading-tight tracking-tight text-slate-900 md:text-5xl">
                        Bridging the Gap Between Surplus and Need.
                    </h2>

                    <p className="mt-6 leading-8 text-slate-600">

                        Usable medicine can sit unused in one place while another
                        organisation struggles to meet demand. MediShare aims to
                        reduce wastage and improve access through a verified,
                        transparent coordination network.

                    </p>

                    <div className="mt-7 space-y-4">

                        {[
                            "Eligible surplus listed by verified organisations only",
                            "Recipients submit documented requirements",
                            "Professional review before any real redistribution"
                        ].map((item) => (
                            <div
                                key={item}
                                className="flex items-start gap-3 text-sm text-slate-600"
                            >

                                <Check
                                    size={18}
                                    className="shrink-0 text-[#238b62]"
                                />

                                {item}

                            </div>
                        ))}

                    </div>

                    <a
                        href="#how-it-works"
                        className="mt-8 inline-flex items-center gap-2 text-sm font-semibold text-[#238b62] hover:text-[#176548]"
                    >
                        Learn how MediShare works
                        <ArrowRight size={17} />
                    </a>

                </div>

            </div>

        </section>
    );
}

// ==========================================
// SIX FEATURE CARDS
// ==========================================

function Features() {
    const { user } = useAuth();

    return (
        <section
            id="features"
            className="scroll-mt-24 bg-[#f8fcfa] py-24"
        >

            <div className="mx-auto max-w-7xl px-6">

                <div className="mx-auto mb-14 max-w-xl text-center">

                    <span className="rounded-full bg-emerald-50 px-4 py-2 text-xs text-[#238b62]">
                        Platform Features
                    </span>

                    <h2 className="mt-5 text-4xl font-light tracking-tight text-slate-900 md:text-5xl">
                        Tools Designed for Safe Redistribution
                    </h2>

                </div>

                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">

                    {features.map((feature) => {
                        const destination =
                            getFeatureRoute(feature, user);

                        return (
                            <article
                                key={feature.title}
                                className={`flex flex-col items-center rounded-2xl p-8 text-center transition duration-300 hover:-translate-y-1 hover:shadow-md ${feature.background}`}
                            >

                                <div
                                    className={`mx-auto mb-6 flex h-14 w-14 items-center justify-center rounded-2xl ${feature.iconBackground} ${feature.iconColor}`}
                                >

                                    <feature.icon size={25} />

                                </div>

                                <h3 className="text-lg font-semibold text-slate-800">
                                    {feature.title}
                                </h3>

                                <p className="mt-4 flex-1 text-sm leading-7 text-slate-500">
                                    {feature.description}
                                </p>

                                {feature.adminOnly && (
                                    <span className="mt-3 text-xs font-medium text-slate-500">
                                        Administrator feature
                                    </span>
                                )}

                                {destination ? (
                                    <Link
                                        to={destination}
                                        className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-[#238b62] transition hover:text-[#176548]"
                                    >
                                        {user
                                            ? "Explore Feature"
                                            : "Login to Explore"}

                                        <ArrowRight size={16} />
                                    </Link>
                                ) : (
                                    <span className="mt-6 inline-flex items-center gap-2 text-sm text-slate-500">
                                        <ShieldCheck size={16} />
                                        Admin access required
                                    </span>
                                )}

                            </article>
                        );
                    })}

                </div>

                {/* Regional Hotspot Analytics */}

                <div className="mt-8 flex flex-col items-start justify-between gap-6 rounded-2xl border border-emerald-100 bg-white p-7 md:flex-row md:items-center">

                    <div className="flex items-start gap-4">

                        <div className="rounded-xl bg-emerald-50 p-4 text-[#238b62]">
                            <BrainCircuit size={30} />
                        </div>

                        <div>

                            <h3 className="text-lg font-semibold text-slate-800">
                                Regional Hotspot Intelligence
                            </h3>

                            <p className="mt-2 max-w-2xl text-sm leading-7 text-slate-500">

                                Explore interactive regional maps, demand patterns,
                                wastage risk charts and K-Means clustering insights
                                through the MediShare analytics dashboard.

                            </p>

                        </div>

                    </div>

                    <PrimaryLink to="/dashboard/ml">
                        View Analytics
                    </PrimaryLink>

                </div>

            </div>

        </section>
    );
}

// ==========================================
// HOW IT WORKS
// ==========================================

function HowItWorks() {
    return (
        <section
            id="how-it-works"
            className="scroll-mt-24 bg-white py-24"
        >

            <div className="mx-auto max-w-7xl px-6">

                <div className="mb-14 text-center">

                    <h2 className="text-4xl font-light tracking-tight text-slate-900 md:text-5xl">
                        How MediShare Works
                    </h2>

                    <p className="mt-4 text-slate-500">
                        From surplus inventory to a documented demo transfer.
                    </p>

                </div>

                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">

                    {steps.map((step, index) => (
                        <article
                            key={step.title}
                            className="rounded-2xl border border-emerald-100 bg-white p-6"
                        >

                            <span className="text-sm font-semibold text-[#238b62]">
                                Step {index + 1}
                            </span>

                            <div className="my-5 flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-[#238b62]">

                                <step.icon size={24} />

                            </div>

                            <h3 className="text-lg font-semibold text-slate-800">
                                {step.title}
                            </h3>

                            <p className="mt-3 text-sm leading-7 text-slate-500">
                                {step.description}
                            </p>

                        </article>
                    ))}

                </div>

                <div className="mt-10 text-center">

                    <PrimaryLink to="/register">
                        Join the Network
                    </PrimaryLink>

                </div>

            </div>

        </section>
    );
}

// ==========================================
// ROLE-BASED WORKSPACES
// ==========================================

function Workspaces() {
    const { user } = useAuth();

    const workspaces = [
        {
            role: "donor",
            title: "Donor Workspace",
            icon: Package,
            description:
                "Manage synthetic surplus medicine inventory and monitor requests and transfers.",
            color: "bg-[#effaf4]",
            iconColor: "text-emerald-700",
            items: [
                "Medicine inventory management",
                "Organisation verification",
                "Incoming medicine requests",
                "Transfer history",
                "AI and ML analytics"
            ]
        },
        {
            role: "ngo",
            title: "NGO Workspace",
            icon: HeartHandshake,
            description:
                "Discover reviewed demo inventory and submit medicine requirements.",
            color: "bg-[#eef8fc]",
            iconColor: "text-sky-700",
            items: [
                "Browse available medicines",
                "Submit medicine requests",
                "Organisation verification",
                "Request and transfer tracking",
                "AI and ML analytics"
            ]
        },
        {
            role: "admin",
            title: "Administrator Workspace",
            icon: ShieldCheck,
            description:
                "Manage administrative reviews, simulated allocations and workflow records.",
            color: "bg-[#f4f0fc]",
            iconColor: "text-purple-700",
            items: [
                "Organisation review",
                "Medicine inventory review",
                "Medicine request approval",
                "Smart matching recommendations",
                "Transfer management and audits"
            ]
        }
    ];

    return (
        <section
            id="workspaces"
            className="scroll-mt-24 bg-[#f8fcfa] py-24"
        >

            <div className="mx-auto max-w-7xl px-6">

                <div className="mb-12 text-center">

                    <span className="rounded-full bg-emerald-50 px-4 py-2 text-xs font-medium text-[#238b62]">
                        Role-Based Access
                    </span>

                    <h2 className="mt-5 text-4xl font-light tracking-tight text-slate-900 md:text-5xl">
                        One Platform, Three Workspaces
                    </h2>

                    <p className="mt-4 text-slate-500">
                        Dedicated tools for every organisation role.
                    </p>

                </div>

                <div className="grid gap-6 md:grid-cols-3">

                    {workspaces.map((workspace) => (
                        <article
                            key={workspace.role}
                            className={`flex flex-col rounded-2xl border border-white p-7 ${workspace.color}`}
                        >

                            <div className={`mb-5 inline-flex h-14 w-14 items-center justify-center rounded-xl bg-white ${workspace.iconColor}`}>

                                <workspace.icon size={28} />

                            </div>

                            <h3 className="text-xl font-semibold text-slate-800">
                                {workspace.title}
                            </h3>

                            <p className="mt-3 text-sm leading-7 text-slate-600">
                                {workspace.description}
                            </p>

                            <div className="mt-6 flex-1 space-y-3">

                                {workspace.items.map((item) => (
                                    <div
                                        key={item}
                                        className="flex items-start gap-2 text-sm text-slate-600"
                                    >
                                        <Check
                                            size={16}
                                            className="mt-0.5 shrink-0 text-[#238b62]"
                                        />

                                        {item}
                                    </div>
                                ))}

                            </div>

                            <div className="mt-8">

                                {user?.role === workspace.role ? (
                                    <PrimaryLink to="/dashboard">
                                        Open Workspace
                                    </PrimaryLink>
                                ) : user ? (
                                    <span className="inline-flex items-center gap-2 text-sm text-slate-500">
                                        <ShieldCheck size={16} />
                                        Separate account required
                                    </span>
                                ) : workspace.role === "admin" ? (
                                    <Link
                                        to="/login"
                                        className="inline-flex items-center gap-2 rounded-md bg-white px-5 py-3 text-sm font-medium text-purple-700 hover:bg-purple-50"
                                    >
                                        Administrator Login
                                        <ArrowRight size={16} />
                                    </Link>
                                ) : (
                                    <PrimaryLink to="/register">
                                        Register Organisation
                                    </PrimaryLink>
                                )}

                            </div>

                        </article>
                    ))}

                </div>

            </div>

        </section>
    );
}

// ==========================================
// SAFETY AND TRUST
// ==========================================

function Safety() {
    const principles = [
        {
            title: "Verified organisations",
            description:
                "Only reviewed organisation accounts participate in the demo redistribution network.",
            icon: ShieldCheck,
            color: "bg-emerald-100 text-emerald-700"
        },
        {
            title: "Authorised transfers",
            description:
                "Real transfers require approval from an authorised professional.",
            icon: ArrowLeftRight,
            color: "bg-sky-100 text-sky-700"
        },
        {
            title: "Eligibility checks",
            description:
                "Medicine eligibility requires independent professional assessment.",
            icon: Check,
            color: "bg-yellow-100 text-amber-700"
        },
        {
            title: "Transparent records",
            description:
                "Simulated allocations and administrative decisions are documented.",
            icon: ClipboardList,
            color: "bg-purple-100 text-purple-700"
        }
    ];

    return (
        <section className="bg-white px-6 py-24">

            <div className="mx-auto grid max-w-7xl items-center gap-12 rounded-3xl bg-[#d9f3e6] p-8 md:grid-cols-2 md:p-14">

                <div>

                    <span className="rounded-full bg-white/60 px-4 py-2 text-xs text-[#238b62]">
                        Safety and Trust
                    </span>

                    <h2 className="mt-5 text-4xl font-light tracking-tight text-[#19352a]">
                        Safety Comes Before Every Transfer.
                    </h2>

                    <p className="mt-5 text-sm leading-7 text-slate-600">

                        MediShare is built for coordination between verified
                        organisations, with authorised professional review and
                        compliance required before real medicine redistribution.

                    </p>

                    <div className="mt-6 flex items-start gap-3 rounded-xl border border-red-100 bg-red-50 p-4 text-sm leading-6 text-red-800">

                        <Ban
                            size={23}
                            className="mt-1 shrink-0"
                        />

                        <p>
                            <strong>Never redistributed:</strong> expired,
                            recalled or otherwise ineligible medicines.
                        </p>

                    </div>

                    <div className="mt-4 flex items-start gap-3 rounded-xl border border-emerald-200 bg-white/80 p-4 text-sm leading-6 text-slate-600">

                        <BrainCircuit
                            size={23}
                            className="mt-1 shrink-0 text-[#238b62]"
                        />

                        <p>
                            <strong>AI is advisory only.</strong> Predictions
                            and matching recommendations do not establish
                            medicine eligibility or authorise real transfers.
                        </p>

                    </div>

                </div>

                <div className="grid gap-4 sm:grid-cols-2">

                    {principles.map((item) => (
                        <div
                            key={item.title}
                            className="rounded-xl bg-white p-6"
                        >

                            <div className={`mb-4 inline-flex rounded-full p-3 ${item.color}`}>

                                <item.icon size={22} />

                            </div>

                            <h3 className="font-semibold text-slate-800">
                                {item.title}
                            </h3>

                            <p className="mt-3 text-sm leading-6 text-slate-500">
                                {item.description}
                            </p>

                        </div>
                    ))}

                </div>

            </div>

        </section>
    );
}

// ==========================================
// FAQ SECTION
// ==========================================

function FAQ() {
    const [activeIndex, setActiveIndex] =
        useState(null);

    return (
        <section
            id="faqs"
            className="scroll-mt-24 bg-white py-20"
        >

            <div className="mx-auto max-w-3xl px-6">

                <div className="mb-10 text-center">

                    <h2 className="text-4xl font-light tracking-tight text-slate-900">
                        Frequently Asked Questions
                    </h2>

                </div>

                {faqs.map((faq, index) => (
                    <div
                        key={faq.question}
                        className="border-b border-slate-200"
                    >

                        <button
                            type="button"
                            aria-expanded={activeIndex === index}
                            aria-controls={`faq-answer-${index}`}
                            onClick={() =>
                                setActiveIndex(
                                    activeIndex === index
                                        ? null
                                        : index
                                )
                            }
                            className="flex w-full items-center justify-between gap-4 py-6 text-left font-medium text-slate-800"
                        >

                            {faq.question}

                            <ChevronDown
                                size={18}
                                className={`shrink-0 text-[#238b62] transition ${
                                    activeIndex === index
                                        ? "rotate-180"
                                        : ""
                                }`}
                            />

                        </button>

                        {activeIndex === index && (
                            <p
                                id={`faq-answer-${index}`}
                                className="mb-5 rounded-lg bg-emerald-50 p-5 text-sm leading-7 text-slate-600"
                            >
                                {faq.answer}
                            </p>
                        )}

                    </div>
                ))}

            </div>

        </section>
    );
}

// ==========================================
// GET STARTED SECTION
// ==========================================

function GetStarted() {
    const { user } = useAuth();

    return (
        <section
            id="contact"
            className="scroll-mt-24 bg-white px-6 py-20"
        >

            <div className="mx-auto max-w-5xl rounded-3xl bg-gradient-to-r from-[#e7f9ef] to-[#d5f1f5] px-8 py-16 text-center">

                <h2 className="text-4xl font-light tracking-tight text-slate-900 md:text-5xl">
                    Join the MediShare Network
                </h2>

                <p className="mx-auto mt-5 max-w-lg leading-7 text-slate-600">

                    {user
                        ? "Continue to your organisation workspace and explore the MediShare redistribution and analytics tools."
                        : "Register your organisation and explore how technology can support a more transparent medicine redistribution network."}

                </p>

                <div className="mt-8 flex flex-wrap justify-center gap-4">

                    {user ? (
                        <>
                            <PrimaryLink to="/dashboard">
                                Open Dashboard
                            </PrimaryLink>

                            <Link
                                to="/dashboard/ml"
                                className="inline-flex items-center gap-2 rounded-md bg-white px-6 py-3 text-sm font-medium text-[#238b62] hover:bg-emerald-50"
                            >
                                <BrainCircuit size={17} />
                                Explore Analytics
                            </Link>
                        </>
                    ) : (
                        <>
                            <PrimaryLink to="/register">
                                Become a Donor
                            </PrimaryLink>

                            <Link
                                to="/register"
                                className="rounded-md bg-white px-6 py-3 text-sm font-medium text-slate-700 hover:bg-emerald-50"
                            >
                                Register Your NGO
                            </Link>

                            <Link
                                to="/login"
                                className="rounded-md border border-emerald-200 px-6 py-3 text-sm font-medium text-[#238b62] hover:bg-white"
                            >
                                Existing User Login
                            </Link>
                        </>
                    )}

                </div>

                {!user && (
                    <p className="mt-5 text-xs text-slate-500">
                        Select Donor or NGO as your role on the registration page.
                    </p>
                )}

                <p className="mt-5 text-xs text-slate-500">
                    Hackathon prototype. Use synthetic data only.
                </p>

            </div>

        </section>
    );
}

// ==========================================
// FOOTER
// ==========================================

function Footer() {
    const { user } = useAuth();

    return (
        <footer className="bg-[#d9f3e6]">

            <div className="mx-auto grid max-w-7xl gap-10 px-6 py-16 sm:grid-cols-2 lg:grid-cols-4">

                {/* About MediShare */}

                <div>

                    <Logo />

                    <p className="mt-5 text-sm leading-7 text-slate-600">

                        A redistribution coordination platform connecting
                        verified donors with authorised healthcare organisations.

                    </p>

                </div>

                {/* Quick Links */}

                <div>

                    <h3 className="mb-5 font-semibold text-slate-800">
                        Quick Links
                    </h3>

                    <div className="flex flex-col gap-3 text-sm text-slate-600">

                        {navigation.map(([name, href]) => (
                            <a
                                key={name}
                                href={href}
                                className="hover:text-[#238b62]"
                            >
                                {name}
                            </a>
                        ))}

                        <a
                            href="#workspaces"
                            className="hover:text-[#238b62]"
                        >
                            Workspaces
                        </a>

                    </div>

                </div>

                {/* Features */}

                <div>

                    <h3 className="mb-5 font-semibold text-slate-800">
                        Features
                    </h3>

                    <div className="flex flex-col gap-3 text-sm text-slate-600">

                        {features.map((feature) => {
                            const destination =
                                getFeatureRoute(feature, user);

                            return destination ? (
                                <Link
                                    key={feature.title}
                                    to={destination}
                                    className="hover:text-[#238b62]"
                                >
                                    {feature.title}
                                </Link>
                            ) : (
                                <span
                                    key={feature.title}
                                    className="text-slate-500"
                                >
                                    {feature.title} (Admin)
                                </span>
                            );
                        })}

                        <Link
                            to="/dashboard/ml"
                            className="hover:text-[#238b62]"
                        >
                            Regional Hotspot Analytics
                        </Link>

                    </div>

                </div>

                {/* Organisation Links */}

                <div>

                    <h3 className="mb-5 font-semibold text-slate-800">
                        Your Organisation
                    </h3>

                    <div className="flex flex-col gap-3 text-sm text-slate-600">

                        {!user && (
                            <>
                                <Link
                                    to="/login"
                                    className="hover:text-[#238b62]"
                                >
                                    Login
                                </Link>

                                <Link
                                    to="/register"
                                    className="hover:text-[#238b62]"
                                >
                                    Register
                                </Link>
                            </>
                        )}

                        <Link
                            to="/dashboard"
                            className="hover:text-[#238b62]"
                        >
                            Dashboard
                        </Link>

                        <Link
                            to="/dashboard/ml"
                            className="hover:text-[#238b62]"
                        >
                            AI & ML Analytics
                        </Link>

                        {user && user.role !== "admin" && (
                            <Link
                                to="/dashboard/verification"
                                className="hover:text-[#238b62]"
                            >
                                Organisation Verification
                            </Link>
                        )}

                        <a
                            href="#contact"
                            className="hover:text-[#238b62]"
                        >
                            Get Started
                        </a>

                    </div>

                </div>

            </div>

            {/* Footer Bottom */}

            <div className="mx-auto flex max-w-7xl flex-wrap justify-between gap-3 border-t border-emerald-200 px-6 py-5 text-xs text-slate-500">

                <p>
                    © {new Date().getFullYear()} MediShare.
                    All rights reserved.
                </p>

                <p>
                     Demo data only.
                </p>

            </div>

        </footer>
    );
}

// ==========================================
// MAIN HOMEPAGE COMPONENT
// ==========================================

export default function Home() {
    return (
        <div className="min-h-screen overflow-x-clip bg-white text-slate-900">

            <Navbar />

            <main>

                <Hero />

                <Statistics />

                <About />

                <Features />

                <HowItWorks />

                <Workspaces />

                <Safety />

                <FAQ />

                <GetStarted />

            </main>

            <Footer />

        </div>
    );
}