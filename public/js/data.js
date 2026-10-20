/* KHUMALO — content data.
   Every vehicle fact carries a status so the site never presents intent as fact:
     concept   – design concept, shown as such
     study     – part of the Project A28 design study; the final car will differ
     planned   – documented plan, not yet engineered or verified
     intent    – design intent / direction
     confirmed – verified (none yet for Project A28)
   Edit this file to update the A28 page, the engineering explorer and the atelier. */
window.KH = window.KH || {};
KH.data = {
  a28: {
    name: 'Project A28',
    status: { key: 'concept', label: 'Early design study' },
    note: 'A28 is the working codename. Project A28, as shown, is an early design study; the final car will differ and will be revealed in person.',
    spec: [
      { k: 'Status', v: 'Early design study; the final car will differ', s: 'study' },
      { k: 'Engine', v: 'Naturally aspirated, studied as a V12', s: 'study' },
      { k: 'Gearbox', v: 'A gated manual', s: 'study' },
      { k: 'Structure', v: 'Carbon-fibre monocoque', s: 'study' },
      { k: 'Aerodynamics', v: 'Channels concealed within the body; active elements hidden until needed', s: 'intent' },
      { k: 'Cockpit', v: 'Analogue gauges and mechanical controls', s: 'intent' },
      { k: 'Production', v: 'Very small numbers, built by hand', s: 'intent' },
      { k: 'Built in', v: 'Western Cape, South Africa', s: 'intent' },
      { k: 'Power, torque, weight, 0–100, top speed', v: 'Shared when the final car is revealed', s: 'intent' }
    ]
  },

  /* Engineering explorer. Facts come from Khumalo's design documents. */
  systems: [
    { id: 'powertrain', name: 'Powertrain', s: 'study', title: 'A naturally aspirated V12',
      body: 'No turbochargers and no hybrid assistance. The engine is chosen for response and sound, and supplied by a specialist motorsport engine partner. Khumalo tunes the intake and exhaust note itself, because the sound is part of the car’s character.',
      facts: [['Configuration', 'V12, naturally aspirated'], ['Supplier', 'Specialist partner, to be announced'], ['Sound tuning', 'Khumalo, with partner']] },
    { id: 'gearbox', name: 'Transmission', s: 'study', title: 'Six speeds, through an open gate',
      body: 'A manual gearbox with a visible metal gate, so every change is felt and heard. The gear linkage and pedal box are engineered in-house to give the mechanical feel the car is built around.',
      facts: [['Type', 'Six-speed gated manual'], ['Linkage and pedal box', 'Khumalo engineering'], ['Gearbox', 'Specialist partner']] },
    { id: 'structure', name: 'Structure', s: 'study', title: 'A carbon-fibre monocoque',
      body: 'The monocoque is the core of the car. It sets the stiffness, the weight and the proportions, which is why it is planned to be designed and built in Khumalo’s own workshop rather than bought in.',
      facts: [['Chassis', 'Carbon-fibre monocoque'], ['Built by', 'Khumalo R&D workshop'], ['Body', 'Composite, designed in-house']] },
    { id: 'aero', name: 'Aerodynamics', s: 'study', title: 'Air, shaped by the body',
      body: 'There is no fixed wing. Air is managed through channels sculpted into the bodywork, and any active elements stay hidden until they are needed, so the silhouette stays clean at rest.',
      facts: [['Approach', 'Concealed channels'], ['Active aero', 'Hidden until deployed'], ['Visible wing', 'None']] },
    { id: 'chassis', name: 'Chassis & brakes', s: 'study', title: 'Tuned for the road, proven on track',
      body: 'Fully adjustable suspension and carbon-ceramic brakes come from specialist motorsport partners and are tuned to the Khumalo chassis.',
      facts: [['Suspension', 'Fully adjustable dampers'], ['Brakes', 'Carbon-ceramic'], ['Steering', 'Matched to custom geometry']] },
    { id: 'cockpit', name: 'Cockpit', s: 'study', title: 'An analogue sanctuary',
      body: 'Mechanical gauges, tactile switches and natural materials. Technology is there to serve the driver, never to filter the experience.',
      facts: [['Gauges', 'Mechanical, analogue'], ['Materials', 'Leather, wood, titanium'], ['Switchgear', 'Physical, mechanical']] }
  ],

  inHouse: [['Carbon monocoque and chassis', 'R&D workshop'], ['Bodywork and aerodynamics', 'Design team'], ['Interior and trim', 'Craftsmanship team'], ['Pedal box and gear linkage', 'Engineering'], ['Badging and crest', 'Atelier'], ['Intake and exhaust sound', 'Engineering, with partner'], ['Final assembly and testing', 'Atelier']],
  partners: [['Engine', 'Naturally aspirated'], ['Gearbox', 'Manual'], ['Suspension and dampers', 'Fully adjustable'], ['Brakes', 'Carbon-ceramic'], ['Steering rack', 'Custom geometry'], ['ECUs and wiring', 'Motorsport grade'], ['Tyres, glass and lighting', 'Road certified']],

  /* Atelier options. All are the concept palette from Khumalo's colour and material studies. */
  atelier: {
    groups: [
      { id: 'paint', name: 'Exterior paint', note: 'The body colour.', options: [
        { id: 'studio', name: 'Studio Black', sub: 'As shown in the render', hex: null },
        { id: 'satin-white', name: 'Satin White', sub: 'Warm, soft satin', hex: '#ECE6DA' },
        { id: 'verde-mara', name: 'Verde Mara', sub: 'Deep, rich green', hex: '#1D4434' },
        { id: 'verde-pampa', name: 'Verde Pampa', sub: 'Softer, natural green', hex: '#6E8467' },
        { id: 'grigio-londra', name: 'Grigio Londra', sub: 'Architectural grey', hex: '#4A4C4F' },
        { id: 'azzurro', name: 'Azzurro Sardegna', sub: 'Light coastal blue', hex: '#7AA3BF' },
        { id: 'rose-gold', name: 'Rose Gold', sub: 'Special editions', hex: '#C4917C' } ] },
      { id: 'metal', name: 'Accent metal', note: 'Pinstripes and wheels.', options: [
        { id: 'gold', name: 'Gold', hex: '#C9A54A' },
        { id: 'bronze', name: 'Bronze', hex: '#A8774A' },
        { id: 'titanium', name: 'Titanium', hex: '#9AA0A6' },
        { id: 'rose', name: 'Rose gold', hex: '#C99A85' },
        { id: 'silver', name: 'Silver', hex: '#D8DADC' } ] },
      { id: 'leather', name: 'Leather', note: 'Seats and cabin.', options: [
        { id: 'tan', name: 'Tan', hex: '#B0784A' },
        { id: 'saddle', name: 'Saddle brown', hex: '#7A4A2C' },
        { id: 'cognac', name: 'Cognac', hex: '#9A5A2E' },
        { id: 'ivory', name: 'Ivory', hex: '#E6DAC6' },
        { id: 'forest', name: 'Forest green', hex: '#2F4A36' } ] },
      { id: 'carbon', name: 'Carbon finish', note: 'Exposed structure and lower aero.', options: [
        { id: 'brown', name: 'Brown carbon', hex: '#5A3E2B' },
        { id: 'blue', name: 'Blue-tinted carbon', hex: '#2C3A4E' },
        { id: 'forged', name: 'Matte forged carbon', hex: '#2A2A2A' } ] },
      { id: 'stitch', name: 'Stitching', note: 'Hand-finished, inspired by nature.', options: [
        { id: 'tonal', name: 'Tonal', hex: null },
        { id: 'contrast-ivory', name: 'Contrast ivory', hex: '#EDE6D6' },
        { id: 'contrast-metal', name: 'Matched to accent metal', hex: null } ] },
      { id: 'wood', name: 'Wood veneer', note: 'A minimal accent on the console.', options: [
        { id: 'none', name: 'None' },
        { id: 'walnut', name: 'Walnut accent', hex: '#5B3A24' } ] }
    ],
    /* Khumalo colour-pairing guidance (exterior → interior + metal) */
    pairings: {
      'satin-white': { leather: 'tan', metal: 'gold' },
      'verde-mara': { leather: 'ivory', metal: 'titanium' },
      'verde-pampa': { leather: 'saddle', metal: 'bronze' },
      'grigio-londra': { leather: 'saddle', metal: 'rose' },
      'azzurro': { leather: 'cognac', metal: 'silver' },
      'rose-gold': { leather: 'forest', metal: 'gold' },
      'studio': { leather: 'tan', metal: 'gold' }
    },
    defaults: { paint: 'studio', metal: 'gold', leather: 'tan', carbon: 'brown', stitch: 'contrast-metal', wood: 'none' }
  },

  /* 3D model of Project A28. Set to 'assets/models/a28.glb' once the file has been added;
     the A28 studio then shows a 3D mode and the atelier a "View in 3D" button. */
  model3d: 'assets/models/a28.glb',

  /* Client accounts (Supabase). The publishable key is designed to be public: the database's
     row-level security decides what each signed-in client can see. Never put the secret key here. */
  /* Public key for app notifications (Web Push). The private key lives only in the hosting settings. */
  vapidPublicKey: 'BIFISyvcE2hFXg4S5E3uzqxLKgTDboi64uePDyL84KiBkvC-XA0btVnpX_6ZZvvYFUVWX0MxgZV08OOTfTTeN58',

  supabase: { url: 'https://tpftiiyswwlfqekqqrmm.supabase.co', key: 'sb_publishable_dm4EmBvYYRWYJE2an-EFJQ_0VBEkFte' }
};
