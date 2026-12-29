/* The English texts, and the shape every language must have (Strings). The texts marked html hold markup and are set with
   set:html; every other one is plain text. The team's roles stay in English in both languages, so they sit in Team.astro */
export const en = {
  meta: {
    title: 'Water Connect | Smart water monitoring with IoT and AI against water pollution and network leaks',
    description: 'Sensors and an AI dashboard that flag water pollution, network leaks and water theft in real time.',
    ogTitle: 'Water Connect | Smart water monitoring with IoT and AI against water pollution and network leaks',
    ogDescription: 'Sensors and an AI dashboard that flag water pollution, network leaks and water theft in real time.',
  },
  contact: 'Contact us',
  tryDemo: 'Try the live demo',
  nav: {
    skip: 'Skip to content',
    label: 'Main',
    devices: 'Devices',
    dashboard: 'Dashboard',
    ai: 'AI Engine',
    roadmap: 'Roadmap',
    market: 'Market',
    team: 'Team',
    demo: 'Demo',
    menu: 'Menu',
    toLight: 'Switch to light theme',
    toDark: 'Switch to dark theme',
    /** the link to the other language, in that language */
    otherLang: "Passa all'italiano",
  },
  hero: {
    /** html */
    title: '<span class="kicker">From broken systems to smart networks</span> The <span class="hl">Water Intelligence</span> Era Starts Here',
    lead: 'Smart IoT Monitoring Solution for Pollution & Leak Detection',
    scene: 'The Olympus dashboard, live on a laptop and on a phone, behind a green valley with clear water and the Water Connect sensor',
  },
  problem: {
    /** html */
    title: '<span class="hl">From source to tap is</span> <strong>broken</strong>',
    lead: 'Periodic checks come after the failure. Meanwhile water drains into the ground or reaches homes contaminated.',
    water: { value: '2.1B', name: 'people lack safe water', alt: 'A glass filled at a kitchen tap' },
    leaks: { value: '$14B', name: 'lost yearly due to leaks', alt: 'Water spraying from a burst pipe in the ground' },
    thefts: { value: '40%', name: 'of losses due to thefts', alt: 'A pipe discharging murky water into a reed bed' },
  },
  modules: {
    /** html */
    title: 'From blind spots to <strong>full control</strong>',
    poseidon: {
      title: 'Safeguarding against contamination',
      text: 'It measures water quality continuously and alerts you the moment a pollutant enters.',
      model: 'The Poseidon sensor in 3D: drag it or use the arrow keys to turn it',
    },
    echo: {
      title: 'Preventing water loss and thefts',
      text: 'It spots pressure drops and unusual draws and points to the stretch of pipe to check.',
      model: 'The Echo sensor in 3D: drag it or use the arrow keys to turn it',
    },
    hygea: {
      title: 'Guaranteeing safe water compliance',
      text: 'It keeps the quality record regulators ask for, from source to tap.',
      model: 'The Hygea sensor in 3D: drag it or use the arrow keys to turn it',
    },
  },
  dashboard: {
    title: 'Monitoring Dashboard',
    lead: 'Every sensor in the network on one map, with its quality, pressure and flow.',
    frame: 'The Olympus dashboard, live, with illustrative data',
    cost: { name: 'Cost Reduction', text: 'Cuts costs and NRW' },
    risk: { name: 'Risk Mitigation', text: 'Safe water, zero fines' },
    track: { name: 'Real-Time Tracking', text: 'Live data from sensors' },
    scale: { name: 'Scalability', text: 'No limits on growth' },
  },
  athena: {
    title: 'AI Engine',
    lead: "Athena reads every sensor's data as it arrives, so the network's problems surface before they turn into a cost.",
    frame: 'Athena in the Olympus dashboard, live, with illustrative data',
    anomaly: { name: 'Anomaly Detection', text: 'Spots leaks and pollution' },
    insight: { name: 'Data Insights', text: 'Turn data into decisions' },
    predict: { name: 'Failure Prediction', text: 'Acts before pipes break' },
  },
  story: {
    title: 'Better water, a healthier landscape',
    scene: 'A clay model of a valley that grows greener, with clearer water, trees, a rising sun and flowers, as each solution comes in: the Poseidon, Hygea and Echo sensors land on it, and the Olympus dashboard rises behind it, first on Athena, then on the map',
    now: { tag: 'Today', title: "Water that's hard to keep an eye on", text: 'With only periodic checks, problems in the network can go unnoticed for a while.' },
    poseidon: { title: 'Clearer water', text: 'Quality is monitored continuously, so contamination is spotted early.' },
    hygea: { title: 'Quality on record', text: 'A continuous quality record helps show the water meets the standards.' },
    echo: { title: 'Less water lost', text: "Leaks and unusual draws are flagged sooner, and more water reaches where it's needed." },
    athena: { title: 'Problems seen coming', text: 'The AI engine spots anomalies and forecasts failures, so crews can act before a pipe gives way.' },
    olympus: { title: 'The whole network in view', text: 'One map for every sensor, to look after the water over time.' },
  },
  roadmap: {
    title: 'Four stages to market',
    model: 'The Water Connect sensor in 3D: drag it or use the arrow keys to turn it',
    s1: { title: 'Monitoring', text: 'Calibration, Energy Harvesting' },
    s2: { title: 'Integration', text: 'Fleet Clustering, Data Management' },
    s3: { title: 'Modeling', text: 'Anomaly Detection, Predictive Maintenance' },
    s4: { title: 'Validation', text: 'Certifications, Market Readiness' },
  },
  market: {
    /** html */
    title: '<span class="kicker">Where we stand in the market</span> The Opportunity is Massive',
    /** html */
    lead: '<span class="hl">A rapidly expanding</span> <strong>market</strong>: smart water monitoring grows from $19B in 2024 to $61.7B in 2034.',
    size: { value: '$61.7B', name: 'market size by 2034' },
    growth: { value: '12.5%', name: 'CAGR 2024–2034' },
    /** html */
    legacy: 'Where legacy stops <strong>we start</strong>: periodic readings give way to real time, AI &amp; automation.',
    source: 'Source',
    chart: 'Market size in billions of US dollars, 2024 to 2034: 19, 21.4, 24.1, 27.1, 30.5, 34.3, 38.5, 43.4, 48.8, 54.9, 61.7',
    unit: 'Market Size (USD Billion)',
    /** the card over the picked bar: the first year, "+12.6% ...", the decimal mark, the amount ({n}) */
    base: 'base year',
    before: 'on the year before',
    decimal: '.',
    value: '${n}B',
  },
  team: {
    title: 'One stack, from sensors to AI',
    /** after a person's name */
    onLinkedIn: 'on LinkedIn',
  },
  footer: {
    title: "Here's how to reach us",
    toTop: 'Water Connect, back to the top',
    lede: 'The Water Intelligence Era Starts Here',
    devices: 'Devices',
    problem: 'The problem',
    dashboard: 'Dashboard',
    ai: 'AI Engine',
    roadmap: 'Roadmap',
    demo: 'Demo',
    market: 'Market',
    growth: 'Growth',
    team: 'Team',
    people: 'The people',
  },
};

export type Strings = typeof en;
