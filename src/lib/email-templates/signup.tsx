import * as React from 'react'

import { Button, Link, Text } from '@react-email/components'

import {
  BRAND_SITE_URL,
  EmailShell,
  bodyText,
  linkStyle,
  primaryButton,
  smallNote,
} from './brand'

interface SignupEmailProps {
  siteName: string
  siteUrl: string
  recipient: string
  confirmationUrl: string
}

export const SignupEmail = ({
  siteName,
  siteUrl,
  recipient,
  confirmationUrl,
}: SignupEmailProps) => (
  <EmailShell
    preview={`Confirm your email for ${siteName}`}
    heading="Confirm your email"
    siteName={siteName}
    siteUrl={siteUrl || BRAND_SITE_URL}
  >
    <Text style={bodyText}>
      Thanks for signing up for{' '}
      <Link href={siteUrl} style={linkStyle}>
        <strong>{siteName}</strong>
      </Link>
      !
    </Text>
    <Text style={bodyText}>
      Please confirm your email address (
      <Link href={`mailto:${recipient}`} style={linkStyle}>
        {recipient}
      </Link>
      ) by tapping the button below:
    </Text>
    <Button style={primaryButton} href={confirmationUrl}>
      Verify email
    </Button>
    <Text style={smallNote}>
      If you didn't create an account, you can safely ignore this email.
    </Text>
  </EmailShell>
)

export default SignupEmail
