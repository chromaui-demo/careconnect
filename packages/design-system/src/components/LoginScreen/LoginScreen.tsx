import clsx from 'clsx';
import type { FormEvent, ReactNode } from 'react';
import { Alert } from '../Alert';
import { AreaPictogram } from '../AreaSign';
import { CareConnectLogo } from '../Navbar';
import { Button } from '../Button';
import { Input, PasswordInput } from '../Input';
import './LoginScreen.css';

export interface LoginScreenStat {
  value: string;
  label: string;
}

export interface LoginScreenImage {
  src: string;
  /** Describe the scene, e.g. "A bright, quiet clinic lounge with sofas and plants". */
  alt: string;
}

export interface LoginScreenProps {
  productName: string;
  productLabel: string;
  headline: string;
  headlineHighlight?: string;
  description: string;
  stats?: LoginScreenStat[];
  complianceNote?: string;
  formTitle: string;
  formSubtitle: string;
  email: string;
  onEmailChange: (value: string) => void;
  password: string;
  onPasswordChange: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  error?: string;
  loading?: boolean;
  demoHint?: string;
  footerNote?: string;
  emailPlaceholder?: string;
  passwordPlaceholder?: string;
  /**
   * Let people reveal the password field with the eye button (default). Turn it off where the form
   * arrives with a password filled in that people should not read, such as a demo account.
   */
  passwordRevealable?: boolean;
  submitLabel?: string;
  className?: string;
  logo?: ReactNode;
  appVersion?: string;
  designSystemVersion?: string;
  /**
   * Which text is the page's `<h1>`. `'headline'` (default) keeps the marketing headline as the h1;
   * `'form'` makes the form title the h1 and renders the headline as a paragraph, for staff sign-in
   * pages where the task is the point of the page.
   */
  primaryHeading?: 'headline' | 'form';
  /**
   * One photograph of the clinic (a waiting room, a clinician at work), framed in a rounded panel
   * under the headline. The design system ships no photos; apps pass their own licensed image.
   */
  image?: LoginScreenImage;
}

export function LoginScreen({
  productName,
  productLabel,
  headline,
  headlineHighlight,
  description,
  stats,
  complianceNote,
  formTitle,
  formSubtitle,
  email,
  onEmailChange,
  password,
  onPasswordChange,
  onSubmit,
  error,
  loading = false,
  demoHint,
  footerNote,
  emailPlaceholder = 'you@example.com',
  passwordPlaceholder = 'Enter your password',
  passwordRevealable = true,
  submitLabel = 'Sign in',
  className,
  logo,
  appVersion,
  designSystemVersion,
  primaryHeading = 'headline',
  image,
}: LoginScreenProps) {
  const HeadlineTag = primaryHeading === 'form' ? 'p' : 'h1';
  const FormTitleTag = primaryHeading === 'form' ? 'h1' : 'h2';
  const versionParts = [
    appVersion && `v${appVersion}`,
    designSystemVersion && `Design system v${designSystemVersion}`,
  ].filter(Boolean);
  return (
    <div className={clsx('cc-login-screen', image && 'cc-login-screen--with-image', className)}>
      <aside className="cc-login-screen__brand" aria-label={`${productName} overview`}>
        <div className="cc-login-screen__brand-inner">
          <header className="cc-login-screen__brand-header">
            {logo ?? (
              <span className="cc-login-screen__logo" role="img" aria-label={productName}>
                <CareConnectLogo size="lg" />
              </span>
            )}
            {logo && <p className="cc-login-screen__product-name">{productName}</p>}
            <p className="cc-login-screen__product-label">{productLabel}</p>
          </header>

          <div className="cc-login-screen__brand-body">
            <HeadlineTag className="cc-login-screen__headline">
              {headline}
              {headlineHighlight && (
                <>
                  <br />
                  <span className="cc-login-screen__headline-accent">{headlineHighlight}</span>
                </>
              )}
            </HeadlineTag>
            <p className="cc-login-screen__description">{description}</p>
          </div>

          {image && (
            <figure className="cc-login-screen__photo">
              <img src={image.src} alt={image.alt} />
            </figure>
          )}

          {stats && stats.length > 0 && (
            <dl className="cc-login-screen__stats">
              {stats.map((stat) => (
                <div key={stat.label} className="cc-login-screen__stat">
                  <dt className="cc-login-screen__stat-value">{stat.value}</dt>
                  <dd className="cc-login-screen__stat-label">{stat.label}</dd>
                </div>
              ))}
            </dl>
          )}

          {complianceNote && <p className="cc-login-screen__compliance">{complianceNote}</p>}
        </div>
      </aside>

      <main className="cc-login-screen__form-panel">
        <div className="cc-login-screen__form-wrap">
          <header className="cc-login-screen__form-header">
            <FormTitleTag className="cc-login-screen__form-title">{formTitle}</FormTitleTag>
            <p className="cc-login-screen__form-subtitle">{formSubtitle}</p>
          </header>

          <form className="cc-login-screen__form" onSubmit={onSubmit} noValidate>
            <Input
              label="Email address"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => onEmailChange(e.target.value)}
              placeholder={emailPlaceholder}
              fullWidth
              required
            />
            <PasswordInput
              label="Password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => onPasswordChange(e.target.value)}
              placeholder={passwordPlaceholder}
              revealable={passwordRevealable}
              fullWidth
              required
            />
            {error && (
              <Alert variant="error" className="cc-login-screen__error">
                {error}
              </Alert>
            )}
            <Button type="submit" variant="primary" size="lg" loading={loading} className="cc-login-screen__submit">
              {submitLabel}
              {!loading && <AreaPictogram area="arrow" size={18} />}
            </Button>
          </form>

          {demoHint && <p className="cc-login-screen__demo-hint">Demo: {demoHint}</p>}
          {footerNote && <p className="cc-login-screen__footer-note">{footerNote}</p>}
          {versionParts.length > 0 && <p className="cc-login-screen__version">{versionParts.join(' · ')}</p>}
        </div>
      </main>
    </div>
  );
}
