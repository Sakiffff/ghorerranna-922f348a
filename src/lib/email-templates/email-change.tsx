import * as React from 'react'

import { Button, Link, Text } from '@react-email/components'

import {
  EmailShell,
  bodyText,
  linkStyle,
  primaryButton,
  smallNote,
} from './brand'

interface EmailChangeEmailProps {
  siteName: string
  // oldEmail is the user's current address (HookData.OldEmail). For the
  // NEW-recipient half of a secure email_change fanout, `email` equals the
  // recipient (NEW), so the "from" line must render oldEmail to read
  // "from OLD to NEW" instead of "from NEW to NEW".
  oldEmail: string
  email: string
  newEmail: string
  confirmationUrl: string
}

export const EmailChangeEmail = ({
  siteName,
  oldEmail,
  newEmail,
  confirmationUrl,
}: EmailChangeEmailProps) => (
  <EmailShell
    preview={`Confirm your email change for ${siteName}`}
    heading="Confirm your email change"
    siteName={siteName}
  >
    <Text style={bodyText}>
      You requested to change your email address for {siteName} from{' '}
      <Link href={`mailto:${oldEmail}`} style={linkStyle}>
        {oldEmail}
      </Link>{' '}
      to{' '}
      <Link href={`mailto:${newEmail}`} style={linkStyle}>
        {newEmail}
      </Link>
      .
    </Text>
    <Text style={bodyText}>Tap the button below to confirm this change:</Text>
    <Button style={primaryButton} href={confirmationUrl}>
      Confirm email change
    </Button>
    <Text style={smallNote}>
      If you didn't request this change, please secure your account immediately.
    </Text>
  </EmailShell>
)

export default EmailChangeEmail
