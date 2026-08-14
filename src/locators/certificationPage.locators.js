/**
 * Locators & routes for the Certification home page.
 * Any selector/URL change for this page is made here only — step files never
 * hard-code selectors.
 */
module.exports = {
  // Relative path (resolved against ENV.URL by actions.goto)
  path: '/certification-home',

  marqueeEyebrow: 'div.marquee-eyebrow',
  marqueeCta: '.marquee .marquee-cta a[title="Go to Adobe Certification Portal"]',

  // First media-wrapper CTAs, matched by their destination
  primaryCertButton: 'a[href*="certification.adobe.com/certifications"]',
  secondaryCoursesButton: 'a[href*="certification.adobe.com/courses"]',

  // Expected destinations (used in assertions)
  expected: {
    portalHost: 'certification.adobe.com',
    certificationsUrl: 'certification.adobe.com/certifications',
    coursesUrl: 'certification.adobe.com/courses',
  },
};
