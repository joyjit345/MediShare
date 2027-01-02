const DEMO_DATABASE = "medishare_hackathon_demo";

function isLocalDemoEnabled() {
    return (
        process.env.NODE_ENV === "development" &&
        process.env.MEDISHARE_DEMO_VERIFICATION === "true"
    );
}

function isHostedSimulationConfigured() {
    return (
        process.env.NODE_ENV === "production" &&
        process.env.MEDISHARE_PUBLIC_SIMULATION === "true" &&
        process.env.MONGODB_DATABASE === DEMO_DATABASE
    );
}

module.exports = {
    DEMO_DATABASE,
    isLocalDemoEnabled,
    isHostedSimulationConfigured
};