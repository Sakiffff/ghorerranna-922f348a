import * as React from 'react'

import { Text } from '@react-email/components'

import { EmailShell, bodyText, codeStyle, smallNote } from './brand'

interface ReauthenticationEmailProps {
  token: string
}

export const ReauthenticationEmail = ({
  token,
}: ReauthenticationEmailProps) => (
  <EmailShell
    preview="Your verification code"
    heading="Confirm reauthentication"
  >
    <Text style={bodyText}>Use the code below to confirm your identity:</Text>
    <Text style={codeStyle}>{token}</Text>
    <Text style={smallNote}>
      This code will expire shortly. If you didn't request this, you can safely
      ignore this email.
    </Text>
  </EmailShell>
)

export default ReauthenticationEmail
