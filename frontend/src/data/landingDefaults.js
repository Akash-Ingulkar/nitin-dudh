// Default content for the public landing page.
// Admins can override any of this from Admin → Landing Page.

export const LANDING_DEFAULTS = {
  hero: {
    // Hero text is in Marathi (shown in the Mukta font)
    badgeText: 'परिसरातील 5,000+ कुटुंबांचा विश्वास',
    tagline: 'शुद्ध दूध · घरपोच सेवा',
    title: 'शुद्ध गाय व म्हशीचे दूध,',
    highlight: 'थेट तुमच्या दारात',
    description: 'नितीन दुग्धालय दररोज सकाळी ताजे आणि शुद्ध दूध तुमच्या घरी पोहोचवते — कोणतीही भेसळ नाही, कोणतेही प्रिझर्वेटिव्ह नाहीत, फक्त आरोग्यदायी पौष्टिकता. राजगड भोरच्या परिसरातील हजारो कुटुंबांचा दहा वर्षांहून अधिक काळाचा विश्वास.',
  },

  stats: [
    { value: '10+', label: 'वर्षांचा विश्वास' },
    { value: '5,000+', label: 'आनंदी कुटुंबे' },
    { value: '15,000+', label: 'लिटर दूध दररोज' },
    { value: '50+', label: 'वितरण कर्मचारी' },
  ],

  brandBanner: {
    badge: '100% Pure & Farm Fresh',
    heading: 'Straight from the Farm to Your Doorstep',
    description: "Every drop of Nitin Dugdhalay Milk is sourced from healthy, well-cared-for cows and buffaloes, chilled and delivered fresh every morning — no preservatives, no shortcuts, just pure, wholesome milk for your family.",
    trustBadges: [
      { icon: 'bi-droplet-fill', label: 'No Adulteration', color: '#ea580c' },
      { icon: 'bi-snow', label: 'Chilled & Hygienic', color: '#16a34a' },
      { icon: 'bi-truck', label: 'Daily Doorstep Delivery', color: '#ea580c' },
      { icon: 'bi-award-fill', label: 'Lab Tested Quality', color: '#16a34a' },
    ],
  },

  featuresHeading: 'Why Choose Nitin Dugdhalay Milk',
  featuresSubheading: 'From the farm to your family — every drop of Nitin Dugdhalay Milk is fresh, pure, and delivered with care.',

  features: [
    {
      icon: 'bi-flower3',
      title: 'Pure Cow Milk',
      desc: 'Sourced from healthy, grass-fed cows — naturally rich in nutrients, easy to digest, and perfect for the whole family.',
      color: '#16a34a', bg: '#dcfce7',
    },
    {
      icon: 'bi-droplet-half',
      title: 'Pure Buffalo Milk',
      desc: 'Thick, creamy buffalo milk packed with protein and calcium — sourced fresh from trusted local farms every day.',
      color: '#ea580c', bg: '#fff3e8',
    },
    {
      icon: 'bi-snow2',
      title: 'Chilled & Hygienically Handled',
      desc: 'Milk is chilled immediately after collection and handled hygienically at every step — from farm to your doorstep.',
      color: '#16a34a', bg: '#dcfce7',
    },
    {
      icon: 'bi-patch-check-fill',
      title: 'No Adulteration, No Preservatives',
      desc: 'What comes from the cow or buffalo is exactly what reaches your home — no mixing, no chemicals, no shortcuts.',
      color: '#ea580c', bg: '#fff3e8',
    },
    {
      icon: 'bi-truck',
      title: 'Fresh Doorstep Delivery, Daily',
      desc: 'Our delivery team brings fresh milk to your home every single morning, on time, every time.',
      color: '#16a34a', bg: '#dcfce7',
    },
    {
      icon: 'bi-clipboard2-pulse-fill',
      title: 'Lab Tested for Quality',
      desc: 'Every batch is checked for purity and quality before it leaves our collection center, so you can drink with confidence.',
      color: '#ea580c', bg: '#fff3e8',
    },
  ],

  about: {
    heading: 'Serving Fresh Milk to Our Community for Over a Decade',
    paragraph1: "Nitin Dugdhalay began as a small family-run milk supply business with a simple promise — deliver pure, unadulterated cow and buffalo milk straight to people's homes every single morning. Over the years, that promise has grown into a trusted daily service for thousands of households across our region.",
    paragraph2: "Today, Nitin Dugdhalay combines traditional dairy values with modern technology — our delivery team uses a smart management system to ensure accurate deliveries, transparent billing, and reliable service, every day of the year.",
    stats: [
      { value: '10+', label: 'Years of Trust' },
      { value: '5,000+', label: 'Happy Families' },
      { value: '15,000+', label: 'Litres Delivered Daily' },
      { value: '50+', label: 'Delivery Staff' },
    ],
    values: [
      { icon: 'bi-droplet-fill', color: '#ea580c', title: 'Purity First', desc: 'No mixing, no preservatives — milk delivered exactly as it comes from the source.' },
      { icon: 'bi-clock-fill', color: '#16a34a', title: 'Punctual Delivery', desc: 'Fresh milk at your doorstep at the same time, every single day.' },
      { icon: 'bi-people-fill', color: '#ea580c', title: 'Customer First', desc: 'Transparent billing, easy payment tracking, and friendly support for every family we serve.' },
      { icon: 'bi-leaf-fill', color: '#16a34a', title: 'Local & Sustainable', desc: 'Sourced from local farmers, supporting our community and reducing supply chain waste.' },
    ],
  },

  branches: [
    {
      name: 'Nitin Dugdhalay — Head Office',
      address: 'Main Road, Near Bus Stand, Toranmal, Maharashtra 425508',
      phone: '+91 98765 43210',
      timing: '5:00 AM – 9:00 PM (All days)',
      isHQ: true,
    },
    {
      name: 'Nitin Dugdhalay — City Branch',
      address: 'Shop No. 12, Main Market Road, Shahada, Maharashtra 425409',
      phone: '+91 98765 43211',
      timing: '6:00 AM – 8:00 PM (All days)',
      isHQ: false,
    },
    {
      name: 'Nitin Dugdhalay — Collection Center',
      address: 'Village Chowk, Taloda Taluka, Nandurbar District, Maharashtra 425413',
      phone: '+91 98765 43212',
      timing: '5:30 AM – 7:30 PM (All days)',
      isHQ: false,
    },
  ],

  contact: {
    address: 'Main Road, Near Bus Stand, Toranmal, Maharashtra 425508',
    phone: '+91 98765 43210',
    email: 'info@nitindugdhalay.com',
  },

  cta: {
    heading: 'Taste the Goodness of Pure Nitin Dugdhalay Milk',
    description: 'Log in to your Nitin Dugdhalay account to view deliveries, invoices, and payment history — all in one place.',
  },
}
