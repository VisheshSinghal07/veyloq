// The app's building blocks, and the motion they share.
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import {
  AccessibilityInfo, Animated, BackHandler, Easing, Image, KeyboardAvoidingView, Modal, Pressable, StyleSheet, Text, TextInput, View,
  type StyleProp, type TextInputProps, type ViewStyle,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Circle, Path, Rect } from "react-native-svg";
import { color, font, type } from "./theme";

export const tap = () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
export const success = () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
export const failure = () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});

export const spring = (value: Animated.Value, toValue: number, bounce = 6) =>
  Animated.spring(value, { toValue, useNativeDriver: true, bounciness: bounce, speed: 16 });
export const timing = (value: Animated.Value, toValue: number, duration = 260, delay = 0) =>
  Animated.timing(value, { toValue, duration, delay, useNativeDriver: true, easing: Easing.out(Easing.cubic) });

/** True inside a screen the person has already seen, so entrances are skipped. */
export const Still = createContext(false);

/** A value that runs once from 0 to 1 when the thing appears. */
export function useEnter(delay = 0, duration = 420) {
  const still = useContext(Still);
  const value = useRef(new Animated.Value(still ? 1 : 0)).current;
  useEffect(() => { if (!still) timing(value, 1, duration, delay).start(); }, [still, value, delay, duration]);
  return value;
}

/** The phone's "remove animations" setting. */
export function useCalm() {
  const [calm, setCalm] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setCalm);
    const heard = AccessibilityInfo.addEventListener("reduceMotionChanged", setCalm);
    return () => heard.remove();
  }, []);
  return calm;
}

/** Rises and fades in. `order` staggers a list. */
export function Reveal({ order = 0, style, children }: { order?: number; style?: StyleProp<ViewStyle>; children: React.ReactNode }) {
  const v = useEnter(Math.min(order, 9) * 60);
  const calm = useCalm();
  return (
    <Animated.View style={[style, { opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [calm ? 0 : 22, 0] }) }] }]}>
      {children}
    </Animated.View>
  );
}

/** Anything that can be pressed sinks a little and ticks under the finger. */
export function Press({ onPress, style, children, label, disabled, grow }: {
  onPress?: () => void; style?: StyleProp<ViewStyle>; children: React.ReactNode; label?: string; disabled?: boolean; grow?: boolean;
}) {
  const scale = useRef(new Animated.Value(1)).current;
  return (
    <Pressable
      accessibilityRole="button" accessibilityLabel={label} disabled={disabled} style={grow && { flex: 1 }}
      onPressIn={() => spring(scale, 0.955, 0).start()}
      onPressOut={() => spring(scale, 1, 4).start()}
      onPress={() => { tap(); onPress?.(); }}
    >
      <Animated.View style={[style, { transform: [{ scale }] }, disabled && { opacity: 0.45 }]}>{children}</Animated.View>
    </Pressable>
  );
}

// Outline icons on a 24 by 24 grid.
const ICONS = {
  home: "M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1Z",
  pages: "M4 5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2ZM8 8h8M8 12h8M8 16h5",
  people: "M16 20v-1.5a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4V20M9 10.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7M22 20v-1.5a4 4 0 0 0-3-3.8M16 3.7a3.5 3.5 0 0 1 0 6.6",
  person: "M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z",
  nfc: "M6 8.3a8 8 0 0 1 0 7.4M9.7 6.2a13 13 0 0 1 0 11.6M13.4 4.3a18 18 0 0 1 0 15.4M17 2.6a22 22 0 0 1 0 18.8",
  share: "M4 12v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7M12 3v13M7 8l5-5 5 5",
  copy: "M9 9h10a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-8a2 2 0 0 1-2-2ZM5 15H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v1",
  eye: "M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12ZM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z",
  edit: "M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z",
  camera: "M3 8a2 2 0 0 1 2-2h2l2-3h6l2 3h2a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2ZM12 16a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z",
  image: "M3 5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2ZM8.5 10a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3ZM21 15l-5-5L5 21",
  plus: "M12 5v14M5 12h14",
  back: "M15 5l-7 7 7 7",
  next: "M9 5l7 7-7 7",
  close: "M6 6l12 12M18 6 6 18",
  check: "M4 12.5 9.5 18 20 6.5",
  search: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14ZM20.5 20.5 16 16",
  phone: "M5 4h3l2 5-2.5 1.5a11 11 0 0 0 6 6L15 14l5 2v3a2 2 0 0 1-2 2A15 15 0 0 1 3 6a2 2 0 0 1 2-2Z",
  chat: "M21 11.5a8.4 8.4 0 0 1-12.3 7.4L3 21l2.1-5.7A8.4 8.4 0 1 1 21 11.5Z",
  mail: "M3 6a1 1 0 0 1 1-1h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1ZM3 7l9 6 9-6",
  trash: "M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6M14 11v6",
  globe: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18",
  out: "M10 17l5-5-5-5M15 12H3M14 3h5a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-5",
  help: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM9.5 9.3a2.6 2.6 0 0 1 5 1c0 1.7-2.5 2-2.5 3.7M12 17h.01",
  scan: "M3 8V5a2 2 0 0 1 2-2h3M16 3h3a2 2 0 0 1 2 2v3M21 16v3a2 2 0 0 1-2 2h-3M8 21H5a2 2 0 0 1-2-2v-3M7 12h10",
  palette: "M12 3a9 9 0 0 0 0 18c1.7 0 2-1.3 1.5-2.4-.6-1.3.3-2.6 1.7-2.6H18a3 3 0 0 0 3-3c0-5.5-4-10-9-10ZM7.5 11h.01M10.5 7.5h.01M15 8h.01",
};
export type IconName = keyof typeof ICONS;

export function Icon({ name, size = 22, tint = color.pearl, weight = 1.8 }: { name: IconName; size?: number; tint?: string; weight?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d={ICONS[name]} stroke={tint} strokeWidth={weight} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

/** The VEYLOQ diamond. */
export function Diamond({ size = 20, tint = color.gold }: { size?: number; tint?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Rect x="5" y="5" width="14" height="14" stroke={tint} strokeWidth="2.2" rotation="45" origin="12, 12" />
    </Svg>
  );
}

export function Button({ title, onPress, icon, quiet, danger, busy, disabled, grow }: {
  title: string; onPress: () => void; icon?: IconName; quiet?: boolean; danger?: boolean; busy?: boolean; disabled?: boolean; grow?: boolean;
}) {
  const ink = danger ? color.red : quiet ? color.pearl : "#0b0a06";
  return (
    <Press onPress={onPress} disabled={disabled || busy} label={title} grow={grow} style={[s.button, quiet || danger ? s.quiet : null]}>
      {!quiet && !danger && <LinearGradient colors={["#f0d378", "#d4af37", "#b8922b"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />}
      {busy ? <Spinner tint={ink} /> : icon && <Icon name={icon} size={18} tint={ink} weight={2.2} />}
      <Text numberOfLines={1} style={[s.buttonText, { color: ink }]}>{title}</Text>
    </Press>
  );
}

export function Spinner({ tint = color.gold, size = 18 }: { tint?: string; size?: number }) {
  const turn = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.timing(turn, { toValue: 1, duration: 800, easing: Easing.linear, useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [turn]);
  return (
    <Animated.View style={{ transform: [{ rotate: turn.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "360deg"] }) }] }}>
      <Svg width={size} height={size} viewBox="0 0 24 24"><Circle cx="12" cy="12" r="9" stroke={tint} strokeWidth="3" strokeDasharray="38 20" strokeLinecap="round" fill="none" /></Svg>
    </Animated.View>
  );
}

export function Field({ label, hint, secret, multiline, ...input }: TextInputProps & { label: string; hint?: string; secret?: boolean }) {
  const [on, setOn] = useState(false);
  const [shown, setShown] = useState(false);
  return (
    <View style={{ gap: 6 }}>
      <Text style={[s.label, on && { color: color.gold }]}>{label}</Text>
      <View style={[s.field, on && s.fieldOn]}>
        <TextInput
          {...input} multiline={multiline} secureTextEntry={secret && !shown} accessibilityLabel={label}
          placeholderTextColor={color.dim} selectionColor={color.gold} cursorColor={color.gold}
          onFocus={() => setOn(true)} onBlur={() => setOn(false)}
          style={[s.input, multiline && { minHeight: 96, textAlignVertical: "top", paddingTop: 14 }]}
        />
        {secret && (
          <Pressable onPress={() => setShown(!shown)} hitSlop={12} accessibilityLabel={shown ? "Hide password" : "Show password"} style={{ paddingHorizontal: 14 }}>
            <Icon name="eye" size={20} tint={shown ? color.gold : color.dim} />
          </Pressable>
        )}
      </View>
      {hint && <Text style={type.small}>{hint}</Text>}
    </View>
  );
}

export function Avatar({ uri, name, size = 52, square }: { uri?: string; name: string; size?: number; square?: boolean }) {
  const letters = name.split(/\s+/).filter(Boolean).map((w) => w[0]).join("").slice(0, 2).toUpperCase();
  const radius = square ? size * 0.24 : size / 2;
  return (
    <View style={[s.avatar, { width: size, height: size, borderRadius: radius }]}>
      <Text style={{ color: color.gold, fontFamily: font.black, fontSize: size * 0.32 }}>{letters}</Text>
      {uri && <Image source={{ uri }} style={[StyleSheet.absoluteFill, { borderRadius: radius, backgroundColor: square ? "#fff" : undefined }]} resizeMode={square ? "contain" : "cover"} />}
    </View>
  );
}

export function Panel({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[s.panel, style]}>{children}</View>;
}

export function Pill({ text, tint = color.gold }: { text: string; tint?: string }) {
  return (
    <View style={[s.pill, { borderColor: tint }]}>
      <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: tint }} />
      <Text style={{ color: tint, fontFamily: font.bold, fontSize: 10, letterSpacing: 1.2, textTransform: "uppercase" }}>{text}</Text>
    </View>
  );
}

/**
 * Something that opens over the screen: a sheet from the bottom, or a popup in the middle.
 * It stays mounted until it has finished leaving.
 */
export function Overlay({ open, onClose, popup, children }: { open: boolean; onClose: () => void; popup?: boolean; children: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  const [mounted, setMounted] = useState(open);
  const v = useRef(new Animated.Value(0)).current;
  const calm = useCalm();
  // The sheet travels its own height, so it starts fully off screen.
  const [height, setHeight] = useState(900);
  useEffect(() => {
    if (open) {
      setMounted(true);
      spring(v, 1, popup ? 9 : 3).start();
    } else timing(v, 0, 190).start(({ finished }) => finished && setMounted(false));
  }, [open, popup, v]);
  if (!mounted) return null;
  return (
    <Modal transparent statusBarTranslucent navigationBarTranslucent visible onRequestClose={onClose} animationType="none">
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1, justifyContent: popup ? "center" : "flex-end", padding: popup ? 22 : 0 }}>
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: "rgba(0,0,0,0.78)", opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0, 1], extrapolate: "clamp" }) }]}>
          <Pressable style={{ flex: 1 }} onPress={onClose} accessibilityLabel="Close" />
        </Animated.View>
        <Animated.View
          style={popup
            ? [s.popup, { opacity: v, transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [calm ? 1 : 0.86, 1] }) }, { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [calm ? 0 : 40, 0] }) }] }]
            : [s.sheet, { paddingBottom: insets.bottom + 18, opacity: calm ? v : 1, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [calm ? 0 : height, 0] }) }] }]}
          onLayout={(e) => { if (!popup) setHeight(e.nativeEvent.layout.height); }}
        >
          {!popup && <View style={s.handle} />}
          {children}
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const Toasts = createContext<(message: string, bad?: boolean) => void>(() => {});
export const useToast = () => useContext(Toasts);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  const [toast, setToast] = useState<{ message: string; bad: boolean }>();
  const v = useRef(new Animated.Value(0)).current;
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const calm = useCalm();
  const show = useCallback((message: string, bad = false) => {
    clearTimeout(timer.current);
    setToast({ message, bad });
    (bad ? failure : success)();
    spring(v, 1, 8).start();
    timer.current = setTimeout(() => timing(v, 0, 220).start(), bad ? 4200 : 2400);
  }, [v]);
  return (
    <Toasts.Provider value={show}>
      {children}
      {toast && (
        <Animated.View pointerEvents="none" accessibilityLiveRegion="polite" style={[s.toast, { top: insets.top + 10, borderColor: toast.bad ? color.red : color.gold, opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [calm ? 0 : -40, 0] }) }] }]}>
          <Icon name={toast.bad ? "close" : "check"} size={18} tint={toast.bad ? color.red : color.gold} weight={2.4} />
          <Text style={[type.heading, { flex: 1, fontSize: 13, lineHeight: 18 }]}>{toast.message}</Text>
        </Animated.View>
      )}
    </Toasts.Provider>
  );
}

/** Lets the phone's back gesture close something that is not a real screen. */
export function useBack(active: boolean, back: () => void) {
  useEffect(() => {
    if (!active) return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => { back(); return true; });
    return () => sub.remove();
  }, [active, back]);
}

const s = StyleSheet.create({
  button: { minHeight: 54, borderRadius: 16, overflow: "hidden", flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 9, paddingHorizontal: 18 },
  quiet: { backgroundColor: color.raised, borderWidth: 1, borderColor: color.line },
  buttonText: { fontFamily: font.bold, fontSize: 15, letterSpacing: 0.2 },
  label: { color: color.silver, fontFamily: font.bold, fontSize: 11, letterSpacing: 1.6, textTransform: "uppercase" },
  field: { flexDirection: "row", alignItems: "center", backgroundColor: color.raised, borderRadius: 14, borderWidth: 1, borderColor: color.line },
  fieldOn: { borderColor: color.gold, backgroundColor: "#1b1a15" },
  input: { flex: 1, minHeight: 52, paddingHorizontal: 15, color: color.pearl, fontFamily: font.body, fontSize: 15 },
  avatar: { backgroundColor: color.goldSoft, alignItems: "center", justifyContent: "center", overflow: "hidden" },
  panel: { backgroundColor: color.panel, borderRadius: 22, borderWidth: 1, borderColor: color.line, padding: 18, gap: 12 },
  pill: { flexDirection: "row", alignItems: "center", gap: 6, borderWidth: 1, borderRadius: 99, paddingHorizontal: 9, paddingVertical: 4, alignSelf: "flex-start" },
  sheet: { backgroundColor: "#121210", borderTopLeftRadius: 30, borderTopRightRadius: 30, borderWidth: 1, borderColor: color.line, padding: 22, gap: 14, maxHeight: "92%" },
  handle: { alignSelf: "center", width: 42, height: 4, borderRadius: 2, backgroundColor: "#3a3a34", marginTop: -8, marginBottom: 4 },
  popup: { backgroundColor: "#131311", borderRadius: 28, borderWidth: 1, borderColor: "rgba(212,175,55,0.4)", padding: 22, gap: 14, maxHeight: "88%" },
  toast: { position: "absolute", left: 16, right: 16, flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: "#1a1915", borderWidth: 1, borderRadius: 16, padding: 15, elevation: 12 },
});

type Question = { title: string; message: string; yes: string; no: string; danger?: boolean; onYes: () => void };

const Questions = createContext<(q: Question) => void>(() => {});
export const useConfirm = () => useContext(Questions);

/** Asks "are you sure?" in the app's own popup instead of the phone's plain box. */
export function ConfirmProvider({ children }: { children: React.ReactNode }) {
  const [question, setQuestion] = useState<Question>();
  const [open, setOpen] = useState(false);
  const ask = useCallback((q: Question) => {
    setQuestion(q);
    setOpen(true);
  }, []);
  return (
    <Questions.Provider value={ask}>
      {children}
      <Overlay popup open={open} onClose={() => setOpen(false)}>
        {question && (
          <View style={{ gap: 12 }}>
            <Text style={type.title}>{question.title}</Text>
            <Text style={type.body}>{question.message}</Text>
            <Button title={question.yes} danger={question.danger} onPress={() => { setOpen(false); question.onYes(); }} />
            <Button quiet title={question.no} onPress={() => setOpen(false)} />
          </View>
        )}
      </Overlay>
    </Questions.Provider>
  );
}
