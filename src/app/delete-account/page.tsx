import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/legal";

export const metadata: Metadata = { title: "Delete your account" };

// The Play Store asks for a public address that explains how to delete an account.
export default function DeleteAccount() {
  return (
    <LegalPage title="Delete your account">
      <p>You can delete your VEYLOQ account yourself at any time, in the Android app or on this website.</p>
      <h2>In the app</h2>
      <p>Open VEYLOQ, choose Account, then “Delete my account”, and type DELETE.</p>
      <h2>On the website</h2>
      <p><Link href="/admin/login">Sign in</Link>, open My profile, go to “Delete my account” at the bottom, and type DELETE. If you have forgotten your password, <Link href="/forgot">set a new one</Link> first.</p>
      <h2>What is deleted</h2>
      <p>Your sign-in, profile, companies, team cards, pictures, documents, saved pages, scanned contacts, details visitors left for you, and visit counts. It happens at once and cannot be undone. Your links, QR codes and NFC cards stop working.</p>
      <p>If you are one of several owners of a shared account, only your own sign-in is removed and the pages stay with the others.</p>
    </LegalPage>
  );
}
