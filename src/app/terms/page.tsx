import type { Metadata } from "next";
import { LegalPage } from "@/components/legal";

export const metadata: Metadata = { title: "Terms" };

export default function Terms() {
  return (
    <LegalPage title="Terms of use">
      <p>By creating an account or using a VEYLOQ page you agree to these terms.</p>
      <h2>Your content</h2>
      <p>You keep ownership of what you upload. You allow VEYLOQ to store it and show it to people who open your links. Only publish information and pictures you have the right to use.</p>
      <h2>What is not allowed</h2>
      <ul>
        <li>Pretending to be another person or business.</li>
        <li>Unlawful, misleading or harmful content, or files that carry malware.</li>
        <li>Using visitors’ details for spam, or passing them on without their permission.</li>
      </ul>
      <p>Pages or accounts that break these rules may be removed.</p>
      <h2>The service</h2>
      <p>VEYLOQ is provided as it is. It may change or be unavailable at times, and no promise is made that it will suit a particular purpose. Keep your own copy of anything important.</p>
      <h2>Ending</h2>
      <p>You can delete your account at any time from the dashboard.</p>
      <h2>Contact</h2>
      <p>Email <a href="mailto:veyloqinfo@gmail.com">veyloqinfo@gmail.com</a>.</p>
    </LegalPage>
  );
}
