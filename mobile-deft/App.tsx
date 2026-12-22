/**
 * App — Root entry point with ThemeProvider, ErrorBoundary, Auth guard, Tab badges, and Stack.
 */
import React from 'react';
import { View, ActivityIndicator, TouchableOpacity, Text, StyleSheet } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { NavigationContainer, DefaultTheme, DarkTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { ThemeProvider, useTheme } from './src/context/ThemeContext';
import { AuthProvider, useAuth } from './src/context/AuthContext';
import { NotificationBadgeProvider } from './src/context/NotificationBadgeContext';
import { ErrorBoundary } from './src/components/ErrorBoundary';
import { UiPreferencesSync } from './src/components/UiPreferencesSync';
import { Icon } from './src/components/Icon';
import { SHADOWS } from './src/constants/theme';

import { LoginScreen } from './src/screens/LoginScreen';
import { RegisterScreen } from './src/screens/RegisterScreen';
import { DashboardScreen } from './src/screens/DashboardScreen';
import { TransactionsScreen } from './src/screens/TransactionsScreen';
import { AddEditTransactionModalScreen } from './src/screens/AddEditTransactionModalScreen';
import { CategoryManagementScreen } from './src/screens/CategoryManagementScreen';
import { BudgetScreen } from './src/screens/BudgetScreen';
import { GoalsScreen } from './src/screens/GoalsScreen';
import { NotificationsScreen } from './src/screens/NotificationsScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';

const AuthStack = createNativeStackNavigator();
const MainStack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const EmptyQuickAddScreen = () => null;

const TabNavigator = ({ navigation }: any) => {
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const bottomPad = Math.max(insets.bottom, 8);

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: isDark ? colors.primaryText : colors.primary,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: {
          backgroundColor: colors.card,
          borderTopColor: colors.border,
          height: 62 + bottomPad,
          paddingBottom: bottomPad,
          paddingTop: 6,
        },
        tabBarLabelStyle: { fontSize: 10, fontWeight: '600' },
      }}
    >
      <Tab.Screen
        name="DashboardTab"
        component={DashboardScreen}
        options={{
          tabBarLabel: 'Tổng quan',
          tabBarIcon: ({ color, size }) => <Icon name="home" size={size - 2} color={color} />,
        }}
      />
      <Tab.Screen
        name="TransactionsTab"
        component={TransactionsScreen}
        options={{
          tabBarLabel: 'Giao dịch',
          tabBarIcon: ({ color, size }) => (
            <Icon name="arrow-right-left" size={size - 2} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="QuickAddTab"
        component={EmptyQuickAddScreen}
        listeners={{
          tabPress: (e) => {
            e.preventDefault();
            navigation.navigate('AddEditTransaction');
          },
        }}
        options={{
          tabBarLabel: () => null,
          tabBarButton: () => (
            <View style={dockStyles.centerSlot}>
              <TouchableOpacity
                activeOpacity={0.88}
                onPress={() => navigation.navigate('AddEditTransaction')}
                accessibilityRole="button"
                accessibilityLabel="Thêm giao dịch mới"
                style={[
                  dockStyles.plusBtn,
                  !isDark && SHADOWS.primaryButton,
                  { backgroundColor: colors.primary },
                ]}
              >
                <Icon name="plus" size={24} color="#FFFFFF" strokeWidth={2.4} />
              </TouchableOpacity>
              <Text
                style={[
                  dockStyles.plusLabel,
                  { color: isDark ? colors.primaryText : colors.primary },
                ]}
              >
                Thêm
              </Text>
            </View>
          ),
        }}
      />
      <Tab.Screen
        name="BudgetTab"
        component={BudgetScreen}
        options={{
          tabBarLabel: 'Ngân sách',
          tabBarIcon: ({ color, size }) => <Icon name="pie-chart" size={size - 2} color={color} />,
        }}
      />
      <Tab.Screen
        name="SettingsTab"
        component={SettingsScreen}
        options={{
          tabBarLabel: 'Cá nhân',
          tabBarIcon: ({ color, size }) => <Icon name="user" size={size - 2} color={color} />,
        }}
      />
    </Tab.Navigator>
  );
};

const dockStyles = StyleSheet.create({
  centerSlot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingBottom: 2,
  },
  plusBtn: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -22,
  },
  plusLabel: {
    fontSize: 10,
    fontWeight: '700',
    marginTop: 2,
  },
});

const RootNavigation = () => {
  const { user, isBootstrapping } = useAuth();
  const { colors, isDark } = useTheme();

  const navTheme = {
    ...(isDark ? DarkTheme : DefaultTheme),
    colors: {
      ...(isDark ? DarkTheme.colors : DefaultTheme.colors),
      primary: colors.primary,
      background: colors.background,
      card: colors.card,
      text: colors.text,
      border: colors.border,
      notification: colors.overBudget,
    },
  };

  if (isBootstrapping) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: 'center',
          alignItems: 'center',
          backgroundColor: colors.background,
        }}
      >
        <StatusBar style={isDark ? 'light' : 'dark'} />
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <NavigationContainer theme={navTheme}>
        {user ? (
          <MainStack.Navigator screenOptions={{ headerShown: false }}>
            <MainStack.Screen name="MainTabs" component={TabNavigator} />
            <MainStack.Screen
              name="AddEditTransaction"
              component={AddEditTransactionModalScreen}
              options={{ presentation: 'transparentModal' }}
            />
            <MainStack.Screen name="CategoryManagement" component={CategoryManagementScreen} />
            <MainStack.Screen name="Goals" component={GoalsScreen} />
            <MainStack.Screen name="Notifications" component={NotificationsScreen} />
          </MainStack.Navigator>
        ) : (
          <AuthStack.Navigator screenOptions={{ headerShown: false }}>
            <AuthStack.Screen name="Login" component={LoginScreen} />
            <AuthStack.Screen name="Register" component={RegisterScreen} />
          </AuthStack.Navigator>
        )}
      </NavigationContainer>
    </>
  );
};

export default function App() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <ErrorBoundary>
          <AuthProvider>
            <UiPreferencesSync />
            <NotificationBadgeProvider>
              <RootNavigation />
            </NotificationBadgeProvider>
          </AuthProvider>
        </ErrorBoundary>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
