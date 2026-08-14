/**
 * Locators for the Adobe IMS sign-in flow and post-login profile indicators.
 * Centralised so a UI change to the login page is fixed in exactly one place.
 */
module.exports = {
  signInCta: '.marquee .marquee-cta a',
  // Robust union covering the legacy IMS field and the current unified sign-in page
  emailInput:
    '#EmailPage-EmailField, input[name="username"], .EmailOrPhoneField__inputs .EmailOrPhoneField__textfield input, input[type="email"]',
  continueButton: { role: 'button', name: 'Continue' },
  passwordInput: '#PasswordPage-PasswordField, input[type="password"], input[name="password"]',
  passwordContinueButton: 'button[data-id="PasswordPage-ContinueButton"]',
  // Any of these becoming visible confirms an authenticated session
  profileIndicator: '.profile-button, .account, [data-toggle="account"], .nav-sign-in .profile-picture',
  profileButton: '.profile-button',
  signOutLink: 'text=Sign Out',
};
