import { redirect } from 'next/navigation'

export default function Home() {
  // The SEO landing route is the public entry point.
  redirect('/voice-property-inspections')
}
