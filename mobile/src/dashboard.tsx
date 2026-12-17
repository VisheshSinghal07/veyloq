import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Alert, BackHandler, Linking, Text, View } from "react-native";
import { WebView } from "react-native-webview";
import { Button } from "./button";
import { color, SITE, ui, type PageLink } from "./common";

type Props = { visible: boolean; onLinks: (links: PageLink[]) => void };

const ours = (url: string) => url === SITE || url.startsWith(`${SITE}/`);

/** The website's own dashboard, so the app and the site never drift apart. */
export function Dashboard({ visible, onLinks }: Props) {
  const web = useRef<WebView<object>>(null);
  const canGoBack = useRef(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!visible) return;
    const back = BackHandler.addEventListener("hardwareBackPress", () => {
      if (!canGoBack.current) return false;
      web.current?.goBack();
      return true;
    });
    return () => back.remove();
  }, [visible]);

  if (failed) {
    return (
      <View style={[ui.screen, ui.content, { justifyContent: "center" }]}>
        <Text style={ui.heading}>The dashboard did not load</Text>
        <Text style={ui.text}>Check your internet connection and try again.</Text>
        <Button label="Try again" onPress={() => setFailed(false)} />
      </View>
    );
  }

  return (
    <WebView<object>
      ref={web}
      source={{ uri: `${SITE}/admin` }}
      style={{ backgroundColor: color.ink }}
      sharedCookiesEnabled
      allowsInlineMediaPlayback
      mediaPlaybackRequiresUserAction={false}
      mediaCapturePermissionGrantType="grant"
      setSupportMultipleWindows={false}
      startInLoadingState
      renderLoading={() => <ActivityIndicator color={color.gold} style={{ position: "absolute", inset: 0 }} />}
      onError={() => setFailed(true)}
      onNavigationStateChange={(state) => {
        canGoBack.current = state.canGoBack;
        // Signed out: forget the last person's pages.
        if (state.url.startsWith(`${SITE}/admin/login`)) onLinks([]);
      }}
      onShouldStartLoadWithRequest={({ url }) => {
        if (ours(url) || url === "about:blank") return true;
        // Google does not allow sign-in inside an app's own browser.
        if (/accounts\.google\.|\/auth\/v1\/authorize/.test(url)) {
          Alert.alert("Sign in with email", "Google sign-in does not work inside the app. Use your email and password. If you only ever used Google, tap Forgot password to set one.");
          return false;
        }
        // Everything else opens in the phone's browser, WhatsApp, dialler and so on.
        Linking.openURL(url).catch(() => {});
        return false;
      }}
      onMessage={({ nativeEvent }) => {
        // Only our own site may say which pages belong to this person.
        if (!ours(nativeEvent.url)) return;
        try {
          const message = JSON.parse(nativeEvent.data);
          if (message?.type !== "pages" || !Array.isArray(message.pages)) return;
          onLinks(message.pages
            .filter((p: { name?: unknown; path?: unknown }) => typeof p.name === "string" && typeof p.path === "string" && p.path.startsWith("/"))
            .map((p: { name: string; path: string; live?: boolean }) => ({ name: p.name, url: SITE + p.path, live: !!p.live })));
        } catch {}
      }}
    />
  );
}
