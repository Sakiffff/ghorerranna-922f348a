import * as React from 'react'

import { Button, Text } from '@react-email/components'

import { EmailShell, bodyText, primaryButton, smallNote } from './brand'

interface MagicLinkEmailProps {
  siteName: string
  confirmationUrl: string
}

export const MagicLinkEmail = ({
  siteName,
  confirmationUrl,
}: MagicLinkEmailProps) => (
  <EmailShell
    preview={`Your login link for ${siteName}`}
    heading="Your login link"
    siteName={siteName}
  >
    <Text style={bodyText}>
      Tap the button below to log in to {siteName}. This link will expire
      shortly.
    </Text>
    <Button style={primaryButton} href={confirmationUrl}>
      Log in
    </Button>
    <Text style={smallNote}>
      If you didn't request this link, you can safely ignore this email.
    </Text>
  </EmailShell>
)

export default MagicLinkEmail
