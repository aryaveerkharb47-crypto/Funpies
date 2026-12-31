const TEXT = {
  invalid_credentials: 'The email or password is not right. Check them, or reset your password.',
  email_not_confirmed: 'Please confirm your email before logging in.',
  user_already_exists: 'This email already has an account. Log in instead, or reset your password if you have forgotten it.',
  weak_password: 'Please choose a stronger password, with at least 8 characters.',
  same_password: 'That is already your password. Please choose a different one.',
  email_address_invalid: 'That email address does not look right. Please check it.',
  email_address_not_authorized: 'We cannot send email to this address yet. The FUNPIES email service is still being set up.',
  over_email_send_rate_limit: 'Too many emails were sent. Please wait a while and try again.',
  over_sms_send_rate_limit: 'Too many codes were sent. Please wait a minute and try again.',
  over_request_rate_limit: 'Too many attempts. Please wait a few minutes and try again.',
  otp_expired: 'That code is wrong or has expired. Check it, or ask for a new one.',
  bad_phone: 'That phone number does not look right. Check the country code and the number.',
  bad_phone_in: 'Indian mobile numbers have 10 digits and start with 6, 7, 8 or 9. Please check yours.',
  phone_login: 'The phone number or password is not right. Check them, or get a code instead.',
  phone_not_confirmed: 'Please confirm this number with a code first.',
  sms_send_failed: 'We could not send a text to this number. Check it, or use another way to log in.',
  phone_provider_disabled: 'Phone login is not available at the moment.',
  provider_disabled: 'This way of logging in is not available at the moment.',
  provider_email_needs_verification: 'Please confirm your email first. We have sent you a link.',
  signup_disabled: 'New accounts are closed at the moment.',
  user_banned: 'This account has been closed.',
};
TEXT.email_exists = TEXT.user_already_exists;

/** Turns Supabase's replies into plain advice. */
export const explain = (err) => TEXT[err.code] ?? (err.name === 'AuthRetryableFetchError' ? 'We could not reach the login service. Please try again.' : err.message);

/** The same for someone coming back from an email link, Google or Apple. */
export const explainReturn = ({ error, reason, provider }) => (provider ? explainProvider(error, reason, provider === 'apple' ? 'Apple' : 'Google') : explainLink(error));
const explainProvider = (error, reason, name) => TEXT[error] ?? ([error, reason].some((c) => ['access_denied', 'user_cancelled_authorize'].includes(c))
  ? `${name} login was cancelled. You can try again, or choose another way.`
  : `${name} login did not finish. Please try again, or choose another way.`);
const explainLink = (code) => (['otp_expired', 'access_denied'].includes(code)
  ? 'This link has expired or was already used. If you have confirmed your email, just log in. Otherwise, ask for a new link.'
  : 'That link did not work. Please log in, or ask for a new link.');
