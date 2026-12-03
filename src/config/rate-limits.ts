export const rateLimits = {
  api: {
    default: {
      requests: 100,
      duration: 60,
    },
    auth: {
      requests: 10,
      duration: 60 * 5,
    },
  },
  web: {
    default: {
      requests: 50,
      duration: 60,
    },
    forms: {
      requests: 20,
      duration: 60 * 2,
    },
  },
  deployments: {
    // Allow 5 deployments per hour per user
    create: {
      requests: 5,
      duration: 60 * 60, // 1 hour
    },
    // Allow 30 status checks per minute
    status: {
      requests: 30,
      duration: 60, // 1 minute
    },
  },
  // Contact form (LAC-6012). Five an hour per IP: well above any real
  // person, well below a bot worth stopping.
  contactForm: {
    requests: 5,
    duration: 60 * 60,
  },
  importPayments: {
    requests: 5,
    duration: 60 * 30,
  },
  createPayment: {
    requests: 10,
    duration: 60 * 5,
  },
  getPayments: {
    requests: 20,
    duration: 60 * 5,
  },
  getAllPayments: {
    requests: 10,
    duration: 60 * 10,
  },
};
