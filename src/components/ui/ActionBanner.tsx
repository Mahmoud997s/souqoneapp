import { View, Text, StyleSheet, TouchableOpacity, ViewStyle, Platform, StyleProp, type ImageRequireSource } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Defs, Pattern, Path, Rect } from 'react-native-svg';
import { Colors } from '../../constants/colors';
import { Gradients } from '../../constants/gradients';
import { Spacing } from '../../constants/spacing';
import { Radius } from '../../constants/radius';
import { createShadow } from '../../constants/shadows';

export interface ActionBannerProps {
  title: string;
  subtitle: string;
  buttonText: string;
  iconName?: keyof typeof Ionicons.glyphMap;
  iconImage?: ImageRequireSource;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
  gradientColors?: readonly [string, string, ...string[]];
}

export function ActionBanner({
  title,
  subtitle,
  buttonText,
  iconName,
  iconImage,
  onPress,
  style,
  gradientColors = Gradients.hero,
}: ActionBannerProps) {
  return (
    <View style={[styles.wrapper, style]}>
      <TouchableOpacity
        style={styles.card}
        activeOpacity={0.88}
        onPress={onPress}
      >
        <LinearGradient
          colors={gradientColors}
          locations={[0, 0.6, 1]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        {/* Grid overlay */}
        <View style={[StyleSheet.absoluteFill, { overflow: 'hidden', pointerEvents: 'none' } as any]}>
          <Svg width="100%" height="100%">
            <Defs>
              <Pattern id="pgrid" width="36" height="36" patternUnits="userSpaceOnUse">
                <Path d="M 36 0 L 0 0 0 36" fill="none" stroke={Colors.whiteAlpha06} strokeWidth="1" />
              </Pattern>
            </Defs>
            <Rect width="100%" height="100%" fill="url(#pgrid)" />
          </Svg>
        </View>

        {/* Icon or 3D Category Image */}
        {iconImage ? (
          <View style={styles.imageContainer} testID="action-banner-image-container">
            <Image
              source={iconImage}
              style={styles.category3dImage}
              contentFit="contain"
              testID="action-banner-icon-image"
              accessibilityElementsHidden={true}
              importantForAccessibility="no-hide-descendants"
            />
          </View>
        ) : iconName ? (
          <View style={styles.iconBox} testID="action-banner-icon-box">
            <Ionicons name={iconName} size={22} color={Colors.whiteAlpha75} />
          </View>
        ) : null}

        {/* Text */}
        <View style={styles.textBlock}>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.subtitle}>{subtitle}</Text>
        </View>

        {/* CTA Button */}
        <TouchableOpacity
          style={styles.ctaBtn}
          onPress={onPress}
          activeOpacity={0.85}
        >
          <Text style={styles.ctaTxt}>{buttonText}</Text>
        </TouchableOpacity>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    paddingHorizontal: Spacing.space4,
    paddingTop: Spacing.space2,
    paddingBottom: Spacing.space3,
  },
  card: {
    borderRadius: Radius.lg,
    overflow: 'hidden',
    paddingHorizontal: 16,
    paddingVertical: 13,
    flexDirection: 'row',
    alignItems: 'center',
    ...createShadow({ color: Colors.slateHeading, offsetY: 4, opacity: 0.1, radius: 8, elevation: 4, tintAndroid: true }),
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.whiteAlpha12,
    justifyContent: 'center',
    alignItems: 'center',
    marginEnd: 12,
    borderWidth: 1,
    borderColor: Colors.whiteAlpha15,
  },
  imageContainer: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
    marginEnd: 12,
  },
  category3dImage: {
    width: 42,
    height: 42,
  },
  textBlock: {
    flex: 1,
    justifyContent: 'center',
    paddingVertical: 2,
    paddingEnd: 10,
  },
  title: {
    fontFamily: 'Almarai_800ExtraBold',
    fontSize: 13,
    lineHeight: 18.5,
    color: Colors.white,
    marginBottom: 4,
    textAlign: 'left',
    writingDirection: 'rtl',
    paddingTop: Platform.OS === 'android' ? 2 : 1,
    includeFontPadding: false,
  },
  subtitle: {
    fontFamily: 'Almarai_400Regular',
    fontSize: 11,
    lineHeight: 16,
    color: Colors.whiteAlpha88,
    textAlign: 'left',
    writingDirection: 'rtl',
    paddingTop: Platform.OS === 'android' ? 1 : 0,
    includeFontPadding: false,
  },
  ctaBtn: {
    backgroundColor: Colors.white,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginStart: 10,
    minHeight: 36,
  },
  ctaTxt: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 11.5,
    lineHeight: 16.5,
    color: Colors.primaryDark,
    textAlign: 'center',
    writingDirection: 'rtl',
    paddingTop: Platform.OS === 'android' ? 1 : 0,
    includeFontPadding: false,
  },
});
