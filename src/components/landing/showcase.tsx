// The landing page's longer story: the films, what a page holds, the dashboard and common questions.
import { ArrowRight, Contact, Download, FileText, Globe, Image as Photos, LayoutGrid, MessageCircle, Nfc, Palette, QrCode, ScanLine, Users, Video } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Film } from "./film";

// Where each scene starts, in seconds.
const tour = [["Intro", 0], ["Profile", 3.8], ["Companies", 13.3], ["Share", 23.3], ["Dashboard", 28.3], ["Contacts", 33.3], ["Style", 38.8], ["Demo", 43.3]] as const;
const tapping = [["Intro", 0], ["The card", 3.4], ["The tap", 8.9], ["Your page", 16.4], ["Updates", 22.9]] as const;

const inside = [
  { icon: Users, name: "Your introduction", text: "Photo, role, a short statement, your story, interests and the figures you are proud of." },
  { icon: LayoutGrid, name: "Up to ten companies", text: "Each with its own logo, banner, colours, address and number." },
  { icon: MessageCircle, name: "One-tap contact", text: "Call, WhatsApp, email and website buttons, with as many numbers as you use." },
  { icon: Contact, name: "Save to phone", text: "Visitors add you to their contacts with one press." },
  { icon: FileText, name: "Catalogues and brochures", text: "Upload PDFs that people can open, download and share." },
  { icon: Photos, name: "Gallery and offerings", text: "Show products, premises and finished work." },
  { icon: Users, name: "Your team", text: "Each team member gets their own card under the company." },
  { icon: QrCode, name: "QR code and link", text: "A branded code to download for print, and a link that never changes." },
  { icon: Palette, name: "Your own look", text: "Colours, fonts, corners, buttons, background and motion." },
  { icon: ScanLine, name: "Card scanner", text: "Photograph a paper card and keep the details. It is read on your own device." },
  { icon: Video, name: "Visit counts", text: "See how often pages are opened and which buttons are pressed." },
  { icon: Globe, name: "No app for visitors", text: "Everything opens in the phone's own browser." },
];

// What the Android app adds to the website.
const perks = [
  [ArrowRight, "Links open in the app", "Tap a VEYLOQ card or scan its code and the page appears inside the app."],
  [Contact, "Keep anyone", "One tap saves a page to your list, another adds it to your phone's contacts."],
  [QrCode, "There without signal", "Pages you have saved, and your own QR code, stay on the phone."],
  [Nfc, "Writes your card", "No second app needed to put your link on an NFC card."],
] as const;

const dashboard = [
  ["overview", "Home", "Visits over two weeks, button taps, new contacts and what is left to finish."],
  ["contacts", "Contacts", "Search, mark as contacted or done, message on WhatsApp and export to Excel."],
  ["share", "Share", "Choose your profile or one company, then send it or show the QR code."],
];

const questions = [
  ["Do the people I send it to need an app or an account?", "No. Your page opens in their browser. They only need an account if they want to keep it in their own saved list."],
  ["I run only one business. Is it useful?", "Yes. A company has its own page and address, and your profile simply shows the one company."],
  ["Which NFC cards work?", "Any blank NFC card or tag that can store a web link, such as an NTAG213. Write your page link to it once with an NFC writing app."],
  ["Which phones can tap a card?", "Phones with NFC. Recent iPhones read a card held near the top, and most Android phones need NFC switched on. Anyone else can scan your QR code."],
  ["Can I change details after printing or writing a card?", "Yes. The link and QR code stay the same, so only the page changes."],
  ["Who can see my page before I publish it?", "Only you. A new company stays a private draft until you press Publish."],
  ["Can I remove everything?", "Yes. Delete my account, under My profile, removes your pages, files and the details people sent you."],
];

export function Watch() {
  return (
    <section id="demo" className="lp-wrap lp-section">
      <p className="lp-kicker" data-reveal>{"// Watch"}</p>
      <h2 className="lp-h2" data-reveal>See it working</h2>
      <p className="lp-lead" data-reveal>A short tour of a profile, its company pages and the dashboard behind them. Then try the demo yourself.</p>
      <Film name="platform" label="Video tour of VEYLOQ" chapters={tour} />
      <div className="mx-auto mt-8 flex max-w-[64rem] flex-wrap justify-center gap-3" data-reveal>
        <Link href="/demo" className="lp-btn lp-btn-gold">Open the live demo <ArrowRight className="size-4" /></Link>
        <Link href="/register" className="lp-btn">Create your page <ArrowRight className="size-4" /></Link>
      </div>
    </section>
  );
}

export function Details() {
  return (
    <>
      <section id="inside" className="lp-wrap lp-section">
        <p className="lp-kicker" data-reveal>{"// On your page"}</p>
        <h2 className="lp-h2" data-reveal>Everything in one place</h2>
        <ul className="lp-inside">
          {inside.map(({ icon: Icon, name, text }, i) => (
            <li key={name} data-reveal style={{ "--delay": `${(i % 4) * 80}ms` } as React.CSSProperties}>
              <Icon className="size-6" aria-hidden />
              <h3>{name}</h3>
              <p>{text}</p>
            </li>
          ))}
        </ul>
      </section>

      <section id="nfc" className="lp-wrap lp-section">
        <p className="lp-kicker" data-reveal><Nfc className="mr-2 inline size-4" aria-hidden />{"// NFC cards"}</p>
        <h2 className="lp-h2" data-reveal>Tap a card,<br />open your page</h2>
        <p className="lp-lead" data-reveal>Put your VEYLOQ link on an NFC card. A tap on a phone opens your page, with nothing to type and nothing to install.</p>
        <Film name="nfc" label="Video showing an NFC card opening a VEYLOQ page" chapters={tapping} />
        <ol className="lp-points">
          {[["Get a blank card", "Any NFC card or tag that stores a web link."], ["Write your link once", "Use the VEYLOQ Android app, or any NFC writing app."], ["Tap to share", "Hold the card to a phone. Update your page whenever you like."]].map(([name, text], i) => (
            <li key={name} data-reveal><strong>0{i + 1}</strong><h3>{name}</h3><p>{text}</p></li>
          ))}
        </ol>
      </section>

      <section id="app" className="lp-wrap lp-section">
        <div className="lp-get" data-reveal>
          <div>
            <p className="lp-kicker">{"// Android app"}</p>
            <h2 className="lp-h2">Better<br />in the app</h2>
            <p className="lp-lead">Tap someone&apos;s card and their page opens right in VEYLOQ. Keep it in one tap, and run your own pages from the same place.</p>
            <a href="/downloads/veyloq.apk" download className="lp-btn lp-btn-gold mt-8"><Download className="size-4" aria-hidden />Download for Android</a>
            <p className="lp-get-note">Free · 38 MB · Android 7 or newer, 64-bit. Writing cards needs a phone with NFC. <a href="#iphone">On an iPhone? See the steps.</a></p>
          </div>
          <ol>
            {[["Download", "Tap the button on your Android phone."], ["Allow the install", "Open the file. Android asks you to allow installs from your browser, because the app is not from the Play Store."], ["Sign in and write", "Use your email and password, open NFC card and tap Write to card."]].map(([name, text], i) => (
              <li key={name}><strong>0{i + 1}</strong><div><h3>{name}</h3><p>{text}</p></div></li>
            ))}
          </ol>
        </div>

        <ul className="lp-perks">
          {perks.map(([Perk, name, text], i) => (
            <li key={name} data-reveal style={{ "--delay": `${i * 90}ms` } as React.CSSProperties}>
              <Perk className="size-5" aria-hidden />
              <h3>{name}</h3>
              <p>{text}</p>
            </li>
          ))}
        </ul>

        <div id="iphone" className="lp-get" data-reveal>
          <div>
            <p className="lp-kicker">{"// iPhone"}</p>
            <h2 className="lp-h2">Add VEYLOQ<br />to your iPhone</h2>
            <p className="lp-lead">Put your dashboard on the home screen. It opens like an app, with nothing to download from a store.</p>
            <Link href="/admin/login" className="lp-btn lp-btn-gold mt-8">Open sign in <ArrowRight className="size-4" aria-hidden /></Link>
            <p className="lp-get-note">Free. iPhone does not let a website write NFC cards, so use a free NFC writing app for that step.</p>
          </div>
          <ol>
            {[["Open in Safari", "On your iPhone, open this site in Safari and tap Open sign in."], ["Add to Home Screen", "Tap Share, then Add to Home Screen. VEYLOQ appears as an icon."], ["Write your card", "Copy your link from the Share tab. In an app such as NFC Tools, add it as a web link and write it to your card."]].map(([name, text], i) => (
              <li key={name}><strong>0{i + 1}</strong><div><h3>{name}</h3><p>{text}</p></div></li>
            ))}
          </ol>
        </div>
      </section>

      <section id="dashboard" className="lp-wrap lp-section">
        <p className="lp-kicker" data-reveal>{"// Your dashboard"}</p>
        <h2 className="lp-h2" data-reveal>Run it from your phone</h2>
        <ul className="lp-screens">
          {dashboard.map(([shot, name, text], i) => (
            <li key={shot} data-reveal style={{ "--delay": `${i * 100}ms` } as React.CSSProperties}>
              <Image src={`/media/screen-${shot}.jpg`} alt={`The ${name} screen`} width={780} height={1688} sizes="(min-width: 760px) 18rem, 70vw" />
              <h3>{name}</h3>
              <p>{text}</p>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

export function Questions() {
  return (
    <section id="questions" className="lp-wrap lp-section">
      <p className="lp-kicker" data-reveal>{"// Questions"}</p>
      <h2 className="lp-h2" data-reveal>Good to know</h2>
      <div className="lp-faq">
        {questions.map(([q, a]) => (
          <details key={q} data-reveal>
            <summary>{q}</summary>
            <p>{a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
