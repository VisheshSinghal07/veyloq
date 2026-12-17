import { ScrollView, Text, View } from "react-native";
import { ui } from "./common";

const STEPS = [
  ["Get a blank NFC card", "Ask for NTAG213, NTAG215 or NTAG216 cards. Stickers and key tags of the same types work too. A metal card needs one made for metal."],
  ["Publish your page", "On the Dashboard tab, fill in your profile or company and publish it. A draft page cannot be seen by visitors."],
  ["Choose the page", "Open the NFC card tab and tap the page this card should open: your profile, or one of your companies."],
  ["Write the card", "Tap Write to card, then hold the card flat against your phone: the back on Android, the top edge on iPhone. Wait for the tick."],
  ["Test it", "Lock the phone, unlock it, and touch the card to it. Your page should open. Try a second phone if you can."],
];

const HELP = [
  ["Do I need to write it again after changing my details?", "No. The card holds only your link, so every change you make shows straight away."],
  ["When do I need to write it again?", "If you press New link on your profile, or want the card to open a different page."],
  ["Does the other person need this app?", "No. Most recent phones open the link by themselves. Android phones need NFC switched on."],
  ["Nothing happens when I touch the card", "Remove a thick or metal phone case, hold the card flat and move it slowly over the back of the phone."],
  ["Can someone else change my card?", "Someone holding it could rewrite it, because the app does not lock cards. Check it now and then with Check what is on a card."],
];

export function HowTo() {
  return (
    <ScrollView style={ui.screen} contentContainerStyle={ui.content}>
      <Text style={ui.title}>Connect a card</Text>
      {STEPS.map(([title, body], i) => (
        <View key={title} style={ui.panel}>
          <Text style={ui.heading}>{i + 1}. {title}</Text>
          <Text style={ui.text}>{body}</Text>
        </View>
      ))}
      <Text style={ui.heading}>Questions</Text>
      {HELP.map(([title, body]) => (
        <View key={title} style={ui.panel}>
          <Text style={ui.heading}>{title}</Text>
          <Text style={ui.text}>{body}</Text>
        </View>
      ))}
    </ScrollView>
  );
}
