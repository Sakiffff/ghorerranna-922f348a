import * as React from 'react'

import {
  Body,
  Container,
  Head,
  Heading,
  Html,
  Img,
  Link,
  Preview,
  Section,
  Text,
} from '@react-email/components'

export const BRAND_SITE_URL = 'https://www.ghorerrannaapp.com'
export const BRAND_LOGO_URL = `${BRAND_SITE_URL}/email-logo.png`

export const turmeric = '#f09602'
export const ink = '#1c1917'
export const muted = '#6b6560'

interface EmailShellProps {
  preview: string
  heading: string
  siteName?: string
  siteUrl?: string
  children: React.ReactNode
}

export const EmailShell = ({
  preview,
  heading,
  siteName = 'GhorerRanna',
  siteUrl = BRAND_SITE_URL,
  children,
}: EmailShellProps) => (
  <Html lang="en" dir="ltr">
    <Head />
    <Preview>{preview}</Preview>
    <Body style={main}>
      <Container style={card}>
        <Section style={header}>
          <Link href={siteUrl}>
            <Img
              src={BRAND_LOGO_URL}
              width="64"
              height="64"
              alt={siteName}
              style={logo}
            />
          </Link>
          <Text style={wordmark}>{siteName}</Text>
        </Section>

        <Section style={content}>
          <Heading style={h1}>{heading}</Heading>
          {children}
        </Section>

        <Section style={footerBar}>
          <Img
            src={BRAND_LOGO_URL}
            width="28"
            height="28"
            alt=""
            style={footerMark}
          />
          <Text style={footerText}>
            Maa-er hate'r ranna, delivered from home kitchens near you.
          </Text>
          <Text style={footerLinks}>
            <Link href={siteUrl} style={footerLink}>
              {siteName}
            </Link>
          </Text>
        </Section>
      </Container>
    </Body>
  </Html>
)

export const bodyText = {
  fontSize: '15px',
  color: muted,
  lineHeight: '1.6',
  margin: '0 0 20px',
}

export const linkStyle = { color: ink, textDecoration: 'underline' }

export const primaryButton = {
  backgroundColor: turmeric,
  color: '#ffffff',
  fontSize: '15px',
  fontWeight: 'bold' as const,
  borderRadius: '999px',
  padding: '14px 28px',
  textDecoration: 'none',
  display: 'inline-block',
}

export const smallNote = {
  fontSize: '12px',
  color: '#9a938c',
  lineHeight: '1.6',
  margin: '28px 0 0',
}

export const codeStyle = {
  fontSize: '30px',
  letterSpacing: '8px',
  fontWeight: 'bold' as const,
  color: ink,
  backgroundColor: '#fff6e6',
  border: `1px solid ${turmeric}33`,
  borderRadius: '12px',
  padding: '16px 20px',
  textAlign: 'center' as const,
  margin: '0 0 20px',
}

const main = {
  backgroundColor: '#ffffff',
  fontFamily:
    "-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif",
  padding: '24px 0',
}

const card = {
  maxWidth: '520px',
  margin: '0 auto',
  border: '1px solid #f0ece7',
  borderRadius: '18px',
  overflow: 'hidden' as const,
}

const header = {
  backgroundColor: turmeric,
  padding: '26px 28px 22px',
  textAlign: 'center' as const,
}

const logo = {
  borderRadius: '16px',
  display: 'block',
  margin: '0 auto',
}

const wordmark = {
  fontSize: '19px',
  fontWeight: 'bold' as const,
  color: '#ffffff',
  letterSpacing: '0.2px',
  margin: '12px 0 0',
}

const content = { padding: '30px 28px 26px' }

const h1 = {
  fontSize: '22px',
  fontWeight: 'bold' as const,
  color: ink,
  margin: '0 0 18px',
}

const footerBar = {
  backgroundColor: '#fffaf2',
  borderTop: '1px solid #f4ece0',
  padding: '22px 28px',
  textAlign: 'center' as const,
}

const footerMark = {
  borderRadius: '8px',
  display: 'block',
  margin: '0 auto 10px',
}

const footerText = {
  fontSize: '12px',
  color: muted,
  lineHeight: '1.6',
  margin: '0 0 6px',
}

const footerLinks = { fontSize: '12px', margin: '0' }

const footerLink = {
  color: turmeric,
  fontWeight: 'bold' as const,
  textDecoration: 'none',
}
