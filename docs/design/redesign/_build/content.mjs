// Real content from hitchhikersgalaxy.guide (pulled 2026-12-05). Nothing here is lorem.
// Ages and titles are the live "Recent Entries" list. Sentences quoted in `body`
// marked real:true are verbatim from the live entries. Others are written in the
// Guide's voice for layout only and are flagged in the README.

export const site = {
  name: "The Hitchhiker's Guide to the Galaxy Guide",
  short: "The Guide",
  panic: "Don't Panic",
  tagline:
    "The standard repository of all knowledge and wisdom. An indispensable companion for all hitchhikers in the universe.",
  nav: ["The Guide", "Popular", "Index", "About"],
  placeholder: "Search the Guide...",
  footer: "Share & Enjoy — Sirius Cybernetics Corporation",
  footerLinks: ["Contact", "Privacy", "Terms"],
  recentSearches: [
    "Vogons",
    "The Answer to the Ultimate Question",
    "Infinite Improbability Drive",
    "Pan Galactic Gargle Blaster",
  ],
};

export const recent = [
  { t: "canada", age: "31 minutes ago", s: "Canada, that vast and frosty enigma to the north of the United States, is a sprawling land of maple syrup, politeness, and more lakes than you can shake a moose at." },
  { t: "kauf eines okcupid -kontos acc6top", age: "8 hours ago", s: "In the vast and bewilderingly complex universe of human interactions, the 'kauf eines okcupid -kontos acc6top' is a curious phenomenon indeed." },
  { t: "website game", age: "14 hours ago", s: "In the vast, unfathomable universe of the world wide web, where the cat videos flow like rivers of pixelated joy, lies a peculiar breed of entertainment known as 'website games.'" },
  { t: "website", age: "14 hours ago", s: "Ah, the website, that delightful digital ether where one can find all manner of information, misinformation, and cat videos." },
  { t: "sweetring acc6top", age: "21 hours ago", s: "Ah, the Sweetring Acc6top! A curious contraption that was purportedly invented in the wet and wild café of an obscure planet named Nibblonia." },
  { t: "privacy", age: "1 day ago", s: "Privacy, dear interstellar traveler, is that elusive concept much like the left sock that disappeared from the laundry realm." },
  { t: "terms", age: "1 day ago", s: "Terms, dear interstellar voyager, are not just something that lawyers throw around like so many poorly constructed space stations." },
  { t: "footer-signup", age: "2 days ago", s: "Ah, the footer-signup, that most delightful of modern contrivances designed to lure unsuspecting website visitors into a vortex of unsolicited newsletters." },
];

export const popular = [{ t: "mantis shrimp", views: 151 }];

// The one entry shown in full on every direction's entry page.
export const entry = {
  t: "canada",
  age: "31 minutes ago",
  views: 12,
  paras: [
    { real: true, x: "Canada, that vast and frosty enigma to the north of the United States, is a sprawling land of maple syrup, politeness, and more lakes than you can shake a moose at." },
    { real: false, x: "Visitors are advised to apologise on arrival. It does not matter to whom. The apology will be accepted, and a second one offered in return, and the exchange may continue for some hours." },
    { real: false, x: "The country is mostly empty, which the locals regard as a feature. Distances are measured in hockey games, and the weather is measured in what you are wearing." },
  ],
  related: ["privacy", "terms", "website"],
};

export const longTitle = "The best way to survive a Ravenous Bugblatter Beast of Traal";
export const spamTitle = "kauf eines okcupid -kontos acc6top";
export const missing = "gargleblasters";
