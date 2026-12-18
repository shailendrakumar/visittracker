import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Feather } from 'expo-vector-icons';

import TodayVisitsScreen from '../screens/TodayVisitsScreen';
import AddVisitScreen from '../screens/AddVisitScreen';
import { Colors } from '../constants/colors';

export type RootStackParamList = {
  Today: undefined;
  AddVisit: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

const headerStyle = {
  backgroundColor: Colors.primary,
  borderBottomWidth: 0,
  elevation: 0,
  shadowOpacity: 0,
};

export default function AppNavigator() {
  return (
    <NavigationContainer>
      <Stack.Navigator
        screenOptions={{
          headerStyle,
          headerTintColor: Colors.textOnPrimary,
          headerLeft: () => (
            <Feather name="arrow-left" size={20} color={Colors.textOnPrimary} />
          ),
        }}
      >
        <Stack.Screen
          name="Today"
          component={TodayVisitsScreen}
          options={{
            title: "Today's Visits",
            headerRight: () => (
              <Feather name="refresh-cw" size={20} color={Colors.textOnPrimary} />
            ),
          }}
        />
        <Stack.Screen
          name="AddVisit"
          component={AddVisitScreen}
          options={{ title: 'New Visit', headerShown: false }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
