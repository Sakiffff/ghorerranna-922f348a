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

interface InviteEmailProps {
  siteName: string
  siteUrl: string
  confirmationUrl: string
}

export const InviteEmail = ({
  siteName,
  siteUrl,
  confirmationUrl,
}: InviteEmailProps) => (
  <EmailShell
    preview={`You've been invited to join ${siteName}`}
    heading="You've been invited"
    siteName={siteName}
    siteUrl={siteUrl || BRAND_SITE_URL}
  >
    <Text style={bodyText}>
      You've been invited to join{' '}
      <Link href={siteUrl} style={linkStyle}>
        <strong>{siteName}</strong>
      </Link>
      . Tap the button below to accept the invitation and create your account.
    </Text>
    <Button style={primaryButton} href={confirmationUrl}>
      Accept invitation
    </Button>
    <Text style={smallNote}>
      If you weren't expecting this invitation, you can safely ignore this
      email.
    </Text>
  </EmailShell>
)

export default InviteEmail
