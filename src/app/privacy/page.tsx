import type { Metadata } from "next";
import { LegalPage } from "@/components/legal";

export const metadata: Metadata = { title: "Privacy" };

export default function Privacy() {
  return (
    <LegalPage title="Privacy">
      <p>VEYLOQ lets business owners publish a page about themselves and their companies and share it by link.</p>
      <h2>What is kept</h2>
      <ul>
        <li>Your sign-in email and a scrambled (hashed) form of your password. If you sign in with Google, the name, email address and picture link that Google shares.</li>
        <li>What you enter about yourself and your companies, including pictures and documents.</li>
        <li>Pages you save, details that visitors choose to leave for you, and contacts you scan from paper cards.</li>
        <li>Details and photos of team members that a company owner adds.</li>
        <li>Counts of visits and button taps. They do not identify the visitor.</li>
        <li>When a visitor leaves their details, a scrambled form of their internet address, for a short time, to stop spam.</li>
      </ul>
      <p>A photo of a paper card is read on your own device and is not uploaded. Only the text you choose to save is kept.</p>
      <h2>The Android app</h2>
      <p>The camera is used only when you take a photo for your page or scan a paper card. NFC is used only to write or read a card you hold to your phone. Your sign-in is kept on your phone until you sign out. The app has no advertising or tracking and does not read your location or contacts.</p>
      <h2>Who can see it</h2>
      <p>Drafts are visible to you only. A published page is visible to anyone who has its link, and the link can be forwarded. Details a visitor leaves are visible only to the owner of that page and the people they let manage it.</p>
      <h2>Cookies</h2>
      <p>Cookies are used to keep you signed in and to remember a page you chose to save while you sign in. There are no advertising or tracking cookies.</p>
      <h2>Services that hold the data</h2>
      <p>Supabase (database and files, in Mumbai), Vercel (website hosting) and Google Gmail (account emails). Data is not sold.</p>
      <h2>Your choices</h2>
      <p>You can edit what you entered at any time. “Delete my account”, in the app under Account or in the dashboard under My profile, removes your account, pages, files and received details. If you left your details with a page owner and want them removed, ask that owner or write to us.</p>
      <h2>Contact</h2>
      <p>Email <a href="mailto:veyloqinfo@gmail.com">veyloqinfo@gmail.com</a>.</p>
    </LegalPage>
  );
}
