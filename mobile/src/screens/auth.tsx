import * as WebBrowser from "expo-web-browser";
import { useEffect, useRef, useState } from "react";
import { Animated, Easing, KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { SITE } from "../config";
import { DeleteAccount } from "../delete-account";
import { supabase } from "../supabase";
import { color, font, type } from "../theme";
import { Button, Diamond, Field, Reveal, useCalm, useToast } from "../ui";

/** A business card that drifts and catches the light. */
function FloatingCard() {
  const drift = useRef(new Animated.Value(0)).current;
  const calm = useCalm();
  useEffect(() => {
    if (calm) return;
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(drift, { toValue: 1, duration: 3200, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      Animated.timing(drift, { toValue: 0, duration: 3200, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [drift, calm]);
  const between = (a: string, b: string) => drift.interpolate({ inputRange: [0, 1], outputRange: [a, b] });
  return (
    <Animated.View style={[s.card, { transform: [{ perspective: 900 }, { rotateX: between("10deg", "-4deg") }, { rotateY: between("-16deg", "14deg") }, { rotateZ: "-5deg" }, { translateY: drift.interpolate({ inputRange: [0, 1], outputRange: [6, -10] }) }] }]}>
      <LinearGradient colors={["#2b281d", "#111110", "#0b0b0b"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[StyleSheet.absoluteFill, { borderRadius: 18 }]} />
      <Animated.View style={[s.shine, { transform: [{ translateX: drift.interpolate({ inputRange: [0, 1], outputRange: [-160, 330] }) }, { rotate: "20deg" }] }]} />
      <View style={{ alignSelf: "flex-end" }}><Diamond size={30} /></View>
      <View style={{ gap: 7 }}>
        <Text style={s.brand}>VEYLOQ</Text>
        <Text style={s.tagline}>ONE IDENTITY · ONE LINK</Text>
      </View>
    </Animated.View>
  );
}

/** What went wrong with registering, in words the person can act on. */
function registerProblem(error: { status?: number; code?: string }) {
  if (!error.status) return "No connection. Check your internet and try again.";
  if (error.status === 429 || error.code === "over_email_send_rate_limit") return "Too many attempts. Wait a few minutes and try again.";
  if (error.code === "weak_password") return "Choose a stronger password.";
  if (error.code === "user_already_exists" || error.code === "email_exists") return "This email already has an account. Sign in instead.";
  if (error.code === "email_address_invalid" || error.code === "validation_failed") return "That email address does not look right.";
  return "We could not finish registering just now. Please try again in a few minutes.";
}

export function Auth() {
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const [joining, setJoining] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (!email.trim() || !password) return toast("Enter your email and password.", true);
    if (joining && password.length < 10) return toast("Use at least 10 characters for the password.", true);
    setBusy(true);
    if (joining) {
      const { data, error } = await supabase.auth.signUp({ email: email.trim(), password, options: { emailRedirectTo: `${SITE}/auth/confirm` } });
      if (error) toast(registerProblem(error), true);
      else if (!data.session) { toast("Check your email for a confirmation link, then sign in."); setJoining(false); }
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (error) toast(error.status ? "The email or password is not correct." : "No connection. Check your internet and try again.", true);
    }
    setBusy(false);
  }

  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: color.ink }}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, justifyContent: "center", padding: 24, paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24, gap: 16 }}>
        <Reveal style={{ alignItems: "center", marginBottom: 18 }}><FloatingCard /></Reveal>
        <Reveal order={1} style={{ gap: 6 }}>
          <Text style={type.kicker}>Beyond a business card</Text>
          <Text style={type.display}>{joining ? "Create your\nidentity." : "Welcome\nback."}</Text>
        </Reveal>
        <Reveal order={2}><Field label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" autoComplete="email" placeholder="you@company.com" /></Reveal>
        <Reveal order={3}><Field label="Password" secret value={password} onChangeText={setPassword} autoCapitalize="none" autoComplete={joining ? "new-password" : "current-password"} placeholder={joining ? "At least 10 characters" : "Your password"} onSubmitEditing={submit} /></Reveal>
        <Reveal order={4} style={{ gap: 16 }}>
          <Button title={joining ? "Create account" : "Sign in"} busy={busy} onPress={submit} />
          <View style={s.links}>
            <Pressable onPress={() => setJoining(!joining)} hitSlop={10}><Text style={s.link}>{joining ? "I have an account" : "Create an account"}</Text></Pressable>
            {!joining && <Pressable onPress={() => WebBrowser.openBrowserAsync(`${SITE}/forgot`)} hitSlop={10}><Text style={s.quiet}>Forgot password</Text></Pressable>}
          </View>
          {joining && (
            <Text style={[type.small, { textAlign: "center" }]}>
              By creating an account you agree to the <Text style={s.inline} onPress={() => WebBrowser.openBrowserAsync(`${SITE}/terms`)}>terms</Text> and{" "}
              <Text style={s.inline} onPress={() => WebBrowser.openBrowserAsync(`${SITE}/privacy`)}>privacy notice</Text>.
            </Text>
          )}
        </Reveal>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

/** A new sign-in without a page yet. */
export function Onboarding({ done }: { done: () => Promise<void> }) {
  const toast = useToast();
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState(false);
  async function create() {
    if (!name.trim()) return toast("Enter your name.", true);
    setBusy(true);
    const { error } = await supabase.rpc("create_my_account", { display_name: name.trim() });
    if (error) toast("Could not create your page. Try again.", true);
    else await done();
    setBusy(false);
  }
  return (
    <View style={{ flex: 1, justifyContent: "center", padding: 24, gap: 18 }}>
      <Diamond size={44} />
      <Text style={type.display}>What name goes{"\n"}on your card?</Text>
      <Field label="Your name" value={name} onChangeText={setName} autoFocus maxLength={80} onSubmitEditing={create} />
      <Button title="Create my page" busy={busy} onPress={create} />
      <Button quiet title="Sign out" onPress={() => supabase.auth.signOut({ scope: "local" })} />
      <Pressable onPress={() => setDeleting(true)} hitSlop={10}><Text style={[s.quiet, { textAlign: "center" }]}>Delete my account</Text></Pressable>
      <DeleteAccount open={deleting} close={() => setDeleting(false)} />
    </View>
  );
}

const s = StyleSheet.create({
  card: { width: 290, height: 172, borderRadius: 18, padding: 22, justifyContent: "space-between", overflow: "hidden", borderWidth: 1, borderColor: "rgba(212,175,55,0.5)", elevation: 20 },
  shine: { position: "absolute", top: -60, width: 46, height: 300, backgroundColor: "rgba(255,255,255,0.07)" },
  brand: { color: color.gold, fontFamily: font.black, fontSize: 20, letterSpacing: 7 },
  tagline: { color: "rgba(255,255,255,0.45)", fontFamily: font.bold, fontSize: 9, letterSpacing: 2.5 },
  links: { flexDirection: "row", justifyContent: "space-between" },
  link: { color: color.gold, fontFamily: font.bold, fontSize: 14 },
  quiet: { color: color.silver, fontFamily: font.body, fontSize: 14 },
  inline: { color: color.gold },
});
