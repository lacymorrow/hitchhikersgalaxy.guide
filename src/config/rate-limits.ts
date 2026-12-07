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
  // No contactForm entry: the contact form's rate limit moved to the shared mail service
  // with the rest of its sending (LAC-9922). Leaving a dead key here would have read like
  // a local limiter that no longer exists.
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
