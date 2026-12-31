
import { useEffect, useState } from 'react';
import {
  Alert,
  StyleSheet,
  Text,
  TextInput,
  View,
  Pressable,
} from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { supabase } from '@/lib/supabase';

export default function ResetPasswordScreen() {
  const { code, error, error_description } =
    useLocalSearchParams<{
      code?: string;
      error?: string;
      error_description?: string;
    }>();

  const [ready, setReady] = useState(false);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;

    const prepareRecovery = async () => {
      if (error) {
        Alert.alert(
          'Reset link error',
          error_description ?? error
        );
        return;
      }

      if (!code) {
        Alert.alert(
          'Invalid reset link',
          'The recovery code is missing or the link has expired.'
        );
        return;
      }

      const { error: sessionError } =
        await supabase.auth.exchangeCodeForSession(code);

      if (sessionError) {
        Alert.alert('Recovery failed', sessionError.message);
        return;
      }

      if (active) setReady(true);
    };

    void prepareRecovery();

    return () => {
      active = false;
    };
  }, [code, error, error_description]);

  const handleUpdatePassword = async () => {
    if (password.length < 8) {
      Alert.alert('Invalid password', 'Use at least 8 characters.');
      return;
    }

    if (password !== confirmPassword) {
      Alert.alert('Passwords do not match', 'Please check both passwords.');
      return;
    }

    setLoading(true);

    try {
      const { error: updateError } =
        await supabase.auth.updateUser({ password });

      if (updateError) throw updateError;

      Alert.alert(
        'Password updated',
        'Your CheapBytes password has been changed successfully.',
        [{
          text: 'Go to Login',
          onPress: async () => {
            await supabase.auth.signOut();
            router.replace('/(auth)/login');
          },
        }]
      );
    } catch (err) {
      Alert.alert(
        'Update failed',
        err instanceof Error
          ? err.message
          : 'Unable to update password.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Create a new password</Text>
      <Text style={styles.description}>
        Enter your new CheapBytes account password below.
      </Text>

      {!ready ? (
        <Text style={styles.description}>
          Validating your recovery link...
        </Text>
      ) : (
        <>
          <TextInput
            style={styles.input}
            placeholder="New password"
            secureTextEntry
            autoCapitalize="none"
            value={password}
            onChangeText={setPassword}
          />

          <TextInput
            style={styles.input}
            placeholder="Confirm new password"
            secureTextEntry
            autoCapitalize="none"
            value={confirmPassword}
            onChangeText={setConfirmPassword}
          />

          <Pressable
            style={[styles.button, loading && styles.disabled]}
            disabled={loading}
            onPress={() => void handleUpdatePassword()}
          >
            <Text style={styles.buttonText}>
              {loading ? 'Updating...' : 'Update Password'}
            </Text>
          </Pressable>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    padding: 24,
    backgroundColor: '#fdf9f2',
  },
  title: {
    fontSize: 26,
    fontWeight: '700',
    marginBottom: 12,
    color: '#5a189a',
  },
  description: {
    fontSize: 15,
    marginBottom: 20,
    color: '#555',
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 10,
    padding: 15,
    marginBottom: 14,
    backgroundColor: '#fff',
  },
  button: {
    backgroundColor: '#5a189a',
    borderRadius: 10,
    padding: 16,
    alignItems: 'center',
  },
  disabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 16,
  },
});
