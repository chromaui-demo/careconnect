import type { ComponentProps } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { expect } from 'storybook/test';
import { LoginScreen } from './LoginScreen';
import { figmaDesign } from '../../figma/links';
import { allModes } from '../../../.storybook/modes';
// A licensed stand-in photo from the portal app, served to Storybook only (see staticDirs in
// .storybook/main.ts; provenance in clinic-lobby.jpg.json beside it). The design system ships no
// photos of its own; apps pass theirs through the `image` prop.
const LOBBY = {
  src: 'photos/clinic-lobby.jpg',
  alt: 'A bright, quiet clinic lounge with sofas, plants and tall windows',
};

// Fixed versions, not the live package.json ones: a release bumps those, and
// the sample version stays independent of workspace releases.
const APP_VERSION = '1.4.0';
const DESIGN_SYSTEM_VERSION = '2.1.0';

const meta: Meta<typeof LoginScreen> = {
  title: 'Components/LoginScreen',
  component: LoginScreen,
  tags: ['autodocs'],
  parameters: {
    design: figmaDesign('Components/LoginScreen'),
    layout: 'fullscreen',
    chromatic: { modes: { mobile: allModes.mobile, desktop: allModes.desktop } },
  },
};

export default meta;
type Story = StoryObj<typeof LoginScreen>;

// email, password, error and loading seed the demo's state rather than being
// passed through, so the fields stay editable in every story.
function LoginScreenDemo({
  email: initialEmail = 'demo.user@example.com',
  password: initialPassword = 'SampleDemoPass1!',
  error: initialError = '',
  loading: initialLoading = false,
  ...props
}: Partial<ComponentProps<typeof LoginScreen>>) {
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState(initialPassword);
  const [error, setError] = useState(initialError);
  const [loading, setLoading] = useState(initialLoading);

  return (
    <LoginScreen
      productName="CareConnect"
      productLabel="Patient portal"
      headline="Your care team,"
      headlineHighlight="one sign-in away."
      description="See test results, book visits, message your care team and pay bills in one place."
      formTitle="Welcome back"
      formSubtitle="Sign in to your patient portal."
      email={email}
      onEmailChange={setEmail}
      password={password}
      onPasswordChange={setPassword}
      error={error}
      loading={loading}
      demoHint="demo.user@example.com / SampleDemoPass1!"
      footerNote="Demo environment. Sample data only."
      onSubmit={(e) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        window.setTimeout(() => {
          setLoading(false);
          if (!email || !password) setError('Enter your email address and password.');
        }, 600);
      }}
      {...props}
    />
  );
}

export const Portal: Story = {
  render: () => (
    <LoginScreenDemo
      image={LOBBY}
      email="demo.user@example.com"
      demoHint="demo.user@example.com / SampleDemoPass1!"
      appVersion={APP_VERSION}
      designSystemVersion={DESIGN_SYSTEM_VERSION}
    />
  ),
};

export const EHR: Story = {
  render: () => (
    <LoginScreenDemo
      productLabel="Clinical EHR"
      headline="Today's clinic,"
      headlineHighlight="at a glance."
      description="Tracking board, charts, orders, labs and billing for clinic staff."
      image={LOBBY}
      primaryHeading="form"
      formTitle="Sign in to CareConnect EHR"
      formSubtitle="Use your clinic staff account."
      email="demo.user@example.com"
      demoHint="demo.user@example.com / SampleDemoPass1!"
      appVersion={APP_VERSION}
      designSystemVersion={DESIGN_SYSTEM_VERSION}
    />
  ),
};

export const Billing: Story = {
  render: () => (
    <LoginScreenDemo
      productLabel="Revenue cycle"
      headline="Billing work queues"
      headlineHighlight=""
      description="Work queues, ERA matching, claim edits and AR for your billing team."
      formTitle="Sign in to billing"
      formSubtitle="Use your billing team account."
      email="demo.user@example.com"
      demoHint="demo.user@example.com / SampleDemoPass1!"
    />
  ),
};

export const WithError: Story = {
  render: () => <LoginScreenDemo error="That email and password don't match. Check both and try again." />,
};

export const Loading: Story = {
  render: () => <LoginScreenDemo loading />,
};

export const EmptySubmitShowsError: Story = {
  render: () => <LoginScreenDemo />,
  play: async ({ canvas, userEvent }) => {
    await userEvent.clear(canvas.getByLabelText('Email address'));
    await userEvent.clear(canvas.getByLabelText('Password'));
    await userEvent.click(canvas.getByRole('button', { name: /Sign in/ }));
    await expect(await canvas.findByRole('alert', {}, { timeout: 3000 })).toHaveTextContent(
      'Enter your email address and password.',
    );
  },
};

export const RevealsTypedPassword: Story = {
  render: () => <LoginScreenDemo />,
  play: async ({ canvas, userEvent }) => {
    const password = canvas.getByLabelText('Password');
    await userEvent.clear(password);
    await userEvent.type(password, 'NewDemoPass2!');
    await userEvent.click(canvas.getByRole('button', { name: 'Show password' }));
    await expect(password).toHaveAttribute('type', 'text');
    await expect(password).toHaveValue('NewDemoPass2!');
  },
};

/** A demo account arrives filled in; its password stays masked, with no way to reveal it. */
export const DemoAccountPrefilled: Story = {
  render: () => (
    <LoginScreenDemo
      image={LOBBY}
      demoHint="demo.user@example.com"
      passwordRevealable={false}
      appVersion={APP_VERSION}
      designSystemVersion={DESIGN_SYSTEM_VERSION}
    />
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByLabelText('Email address')).toHaveValue('demo.user@example.com');
    await expect(canvas.getByLabelText('Password')).toHaveAttribute('type', 'password');
    await expect(canvas.queryByRole('button', { name: 'Show password' })).not.toBeInTheDocument();
  },
};

export const PortalEmailIsEditable: Story = {
  ...Portal,
  play: async ({ canvas, userEvent }) => {
    const email = canvas.getByLabelText('Email address');
    await userEvent.clear(email);
    await userEvent.type(email, 'billing@example.com');
    await expect(email).toHaveValue('billing@example.com');
  },
};

/** Without an `image` the panel carries the headline alone; nothing is drawn in place of a photo. */
export const WithoutPhoto: Story = {
  render: () => <LoginScreenDemo />,
};

export const Narrow: Story = {
  ...Portal,
  globals: { viewport: { value: 'mobile', isRotated: false } },
};
