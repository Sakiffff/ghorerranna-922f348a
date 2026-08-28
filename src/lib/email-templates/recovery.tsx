import * as React from 'react'

import { Button, Text } from '@react-email/components'

import { EmailShell, bodyText, primaryButton, smallNote } from './brand'

interface RecoveryEmailProps {
  siteName: string
  siteUrl?: string
  confirmationUrl: string
}

export const RecoveryEmail = ({
  siteName,
  siteUrl,
  confirmationUrl,
}: RecoveryEmailProps) => (
  <EmailShell
    preview={`Reset your password for ${siteName}`}
    heading="Reset your password"
    siteName={siteName}
    siteUrl={siteUrl}
  >
    <Text style={bodyText}>
      We received a request to reset your password for {siteName}. Tap the
      button below to choose a new password.
    </Text>
    <Button style={primaryButton} href={confirmationUrl}>
      Reset password
    </Button>
    <Text style={smallNote}>
      If you didn't request a password reset, you can safely ignore this email.
      Your password will not be changed.
    </Text>
  </EmailShell>
)

export default RecoveryEmail
