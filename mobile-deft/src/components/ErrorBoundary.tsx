/**
 * ErrorBoundary — Catches unexpected render errors and shows a recoverable fallback.
 */
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { AlertCircle } from 'lucide-react-native';
import { LIGHT_COLORS, RADII } from '../constants/theme';

interface ErrorBoundaryState {
  hasError: boolean;
}

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error) {
    if (__DEV__) {
      console.error('Unhandled UI error:', error);
    }
  }

  private handleReset = () => {
    this.setState({ hasError: false });
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <View style={s.container}>
        <View style={s.card}>
          <View style={s.iconWrap}>
            <AlertCircle size={28} color={LIGHT_COLORS.overBudget} />
          </View>
          <Text style={s.title}>Đã xảy ra sự cố hiển thị</Text>
          <Text style={s.subtitle}>
            Ứng dụng gặp lỗi không mong muốn. Vui lòng thử tải lại màn hình.
          </Text>
          <TouchableOpacity
            style={s.btn}
            onPress={this.handleReset}
            accessibilityRole="button"
            accessibilityLabel="Thử tải lại ứng dụng"
          >
            <Text style={s.btnText}>Thử lại</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }
}

const s = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: LIGHT_COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: LIGHT_COLORS.card,
    borderRadius: RADII.card,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: LIGHT_COLORS.border,
  },
  iconWrap: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: LIGHT_COLORS.expenseBg,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: LIGHT_COLORS.text,
    marginBottom: 6,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    color: LIGHT_COLORS.muted,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 20,
  },
  btn: {
    backgroundColor: LIGHT_COLORS.primary,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: RADII.button,
  },
  btnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
});
