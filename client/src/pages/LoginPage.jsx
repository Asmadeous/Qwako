import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import GoogleButton from '@/components/ui/GoogleButton';
import { toast } from 'react-toastify';

import AuthField from '@/components/ui/AuthField';
import AuthLayout, {
  AuthSubmit,
  FormError,
  authLinkClass,
  checkField,
} from '@/components/ui/AuthLayout';
import Spinner from '@/components/ui/Spinner';
import ResendConfirmation from '@/components/ui/ResendConfirmation';
import { useAuth } from '../../hooks';
import { returnPathFrom } from '@/utils';

const FIELDS = ['email', 'password'];
const check = { email: checkField.email, password: checkField.password };

const LoginPage = () => {
  const auth = useAuth();
  const location = useLocation();
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [unconfirmedEmail, setUnconfirmedEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [redirect, setRedirect] = useState(false);
  const inFlight = useRef(false);
  const fieldRefs = { email: useRef(null), password: useRef(null) };
  const [focusField, setFocusField] = useState(null);

  useEffect(() => {
    if (focusField) fieldRefs[focusField].current?.focus();
  }, [focusField]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((current) => ({ ...current, [name]: value }));
    if (fieldErrors[name])
      setFieldErrors((current) => ({ ...current, [name]: check[name](value) }));
  };

  // Only flag a field once the guest has typed in it and moved on.
  const handleBlur = (e) => {
    const { name, value } = e.target;
    if (value)
      setFieldErrors((current) => ({ ...current, [name]: check[name](value) }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (inFlight.current) return;
    setFormError('');
    setFocusField(null);

    const errors = Object.fromEntries(
      FIELDS.map((field) => [field, check[field](formData[field])]),
    );
    setFieldErrors(errors);
    const firstInvalid = FIELDS.find((field) => errors[field]);
    if (firstInvalid) {
      setFocusField(firstInvalid);
      return;
    }

    inFlight.current = true;
    setSubmitting(true);
    const response = await auth.login({
      ...formData,
      email: formData.email.trim(),
    });
    inFlight.current = false;
    setSubmitting(false);

    if (response.success) {
      toast.success(response.message);
      setRedirect(true);
      return;
    }
    setFormError(response.message);
    setUnconfirmedEmail(response.code === 'email_unverified' ? formData.email.trim() : '');
    if (response.code === 'invalid_credentials') {
      setFormData((current) => ({ ...current, password: '' }));
      setFocusField('password');
    }
  };

  if (redirect)
    return <Navigate to={returnPathFrom(location.state, '/account')} replace />;
  if (auth.loading) return <Spinner />;
  if (auth.user) return <Navigate to="/account" />;

  return (
    <AuthLayout
      title="Welcome back"
      intro="Sign in to book a home or see your bookings."
      footer={
        <>
          New here?{' '}
          <Link className={authLinkClass} to="/register" state={location.state}>
            Create an account
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} noValidate>
        <FormError>{formError}</FormError>
        {unconfirmedEmail && (
          <p className="-mt-3 mb-6 text-sm">
            <ResendConfirmation email={unconfirmedEmail} />
          </p>
        )}
        <AuthField
          id="login-email"
          ref={fieldRefs.email}
          label="Email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          autoFocus
          required
          value={formData.email}
          error={fieldErrors.email}
          onChange={handleChange}
          onBlur={handleBlur}
        />
        <AuthField
          id="login-password"
          ref={fieldRefs.password}
          label="Password"
          labelAside={
            <Link
              to="/forgot-password"
              className="text-sm font-semibold text-ink/70 underline-offset-4 hover:text-ink hover:underline"
            >
              Forgot password?
            </Link>
          }
          name="password"
          type="password"
          autoComplete="current-password"
          required
          value={formData.password}
          error={fieldErrors.password}
          onChange={handleChange}
          onBlur={handleBlur}
        />
        <AuthSubmit busy={submitting} busyText="Signing in...">
          Sign in
        </AuthSubmit>
      </form>
      <GoogleButton />
    </AuthLayout>
  );
};

export default LoginPage;
