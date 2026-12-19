<template>
  <div class="login-page">
    <aside class="login-brand">
      <div class="brand-fx" aria-hidden="true">
        <i class="aurora"></i>
        <i class="glow g1"></i>
        <i class="glow g2"></i>
        <i class="glow g3"></i>
        <i class="grid"></i>
      </div>
      <div class="login-brand-logo brand-content">
        <img
          v-if="settings.storeLogo"
          :src="settings.storeLogo"
          class="login-brand-logo-img"
          alt=""
        />
        <span v-else class="login-brand-tile">
          <i class="bi bi-shop" aria-hidden="true"></i>
        </span>
        <span>{{ settings.storeName || t("app.storeName") }}</span>
      </div>

      <div class="login-brand-hero brand-content">
        <h1>{{ t("login.heroTitle") }}</h1>
        <p>{{ t("login.heroSubtitle") }}</p>
        <div class="login-features">
          <div class="login-feature">
            <span class="login-feature-chip">
              <i class="bi bi-cart3" aria-hidden="true"></i>
            </span>
            <span>{{ t("login.featureCheckout") }}</span>
          </div>
          <div class="login-feature">
            <span class="login-feature-chip">
              <i class="bi bi-boxes" aria-hidden="true"></i>
            </span>
            <span>{{ t("login.featureStock") }}</span>
          </div>
          <div class="login-feature">
            <span class="login-feature-chip">
              <i class="bi bi-bar-chart-line" aria-hidden="true"></i>
            </span>
            <span>{{ t("login.featureReports") }}</span>
          </div>
        </div>
      </div>

      <div class="login-brand-footer brand-content">
        © {{ new Date().getFullYear() }} Mohammad Aljamal · v{{ appVersion }}
      </div>
    </aside>

    <main class="login-side">
      <form class="login-card" novalidate @submit.prevent="submit">
        <h2>
          {{
            setupMode
              ? t("setup.createAdmin")
              : mustChangeAfterLogin
                ? t("changePassword.title")
                : t("login.welcomeBack")
          }}
        </h2>
        <p class="login-subtitle">
          {{
            setupMode
              ? t("setup.subtitle")
              : mustChangeAfterLogin
                ? t("login.mustChangeSubtitle")
                : t("login.welcomeSubtitle")
          }}
        </p>

        <div v-if="error" class="login-error" role="alert">
          <i class="bi bi-exclamation-circle" aria-hidden="true"></i>
          <span>{{ error }}</span>
        </div>

        <AuthField
          v-if="setupMode"
          ref="fullNameField"
          id="login-fullname"
          v-model="fullName"
          :label="t('setup.fullName')"
          icon="bi-person-badge"
          :placeholder="t('login.fullNamePlaceholder')"
          autocomplete="name"
          :error="fieldErrors.fullName"
          @update:model-value="clearFieldError('fullName')"
        />

        <AuthField
          ref="usernameField"
          id="login-username"
          v-model="username"
          :label="t('common.username')"
          icon="bi-person"
          :placeholder="t('login.usernamePlaceholder')"
          autocomplete="username"
          :autofocus="!setupMode"
          :invalid="authFailed"
          :error="fieldErrors.username"
          @update:model-value="clearFieldError('username')"
        />

        <AuthField
          id="login-password"
          v-model="password"
          :label="setupMode ? t('setup.choosePassword') : t('common.password')"
          icon="bi-lock"
          :type="showPassword ? 'text' : 'password'"
          :placeholder="t('login.passwordPlaceholder')"
          :autocomplete="setupMode ? 'new-password' : 'current-password'"
          :invalid="authFailed"
          :error="fieldErrors.password"
          @update:model-value="clearFieldError('password')"
        >
          <template #trailing>
            <button
              class="auth-trailing"
              type="button"
              :aria-label="
                showPassword ? t('login.hidePassword') : t('login.showPassword')
              "
              :title="
                showPassword ? t('login.hidePassword') : t('login.showPassword')
              "
              @click="showPassword = !showPassword"
            >
              <i
                class="bi"
                :class="showPassword ? 'bi-eye-slash' : 'bi-eye'"
                aria-hidden="true"
              ></i>
            </button>
          </template>
        </AuthField>

        <div v-if="setupMode" class="login-note">
          <i class="bi bi-shield-lock" aria-hidden="true"></i>
          {{ t("setup.securityNote") }}
        </div>

        <button class="login-submit" type="submit" :disabled="submitting">
          <span v-if="submitting" class="login-spinner" aria-hidden="true"></span>
          <span>{{
            submitting
              ? t("login.signingIn")
              : setupMode
                ? t("setup.createAdmin")
                : t("login.signIn")
          }}</span>
        </button>

        <p class="login-hint">{{ t("login.hint") }}</p>
      </form>
    </main>
  </div>
</template>

<script setup lang="ts">
import { nextTick, ref } from "vue";
import { useRouter } from "vue-router";
import { useI18n } from "vue-i18n";
import { invoke } from "@tauri-apps/api/core";
import AuthField from "../../components/AuthField.vue";
import { useAuth } from "../../composables/useAuth";
import { useAppLoader } from "../../composables/useAppLoader";
import { useSettingsStore } from "../../stores/settings";

const router = useRouter();
const { t } = useI18n();
const auth = useAuth();
const loader = useAppLoader();
const settings = useSettingsStore();

const appVersion = __APP_VERSION__;
const setupMode = ref(false);
const mustChangeAfterLogin = ref(false);
const username = ref("");
const fullName = ref("");
const password = ref("");
const error = ref("");
const submitting = ref(false);
const showPassword = ref(false);
const authFailed = ref(false);
const fullNameField = ref<{ focus: () => void } | null>(null);
const usernameField = ref<{ focus: () => void } | null>(null);
const fieldErrors = ref<{
  username?: string;
  password?: string;
  fullName?: string;
}>({});

function clearFieldError(field: "username" | "password" | "fullName") {
  fieldErrors.value[field] = undefined;
  authFailed.value = false;
}

async function init() {
  try {
    setupMode.value = await invoke<boolean>("needs_setup");
  } catch (e) {
    error.value = e instanceof Error ? e.message : String(e);
  }
  await nextTick();
  (setupMode.value ? fullNameField.value : usernameField.value)?.focus();
}

async function submit() {
  error.value = "";
  authFailed.value = false;
  fieldErrors.value = {};

  const errors: typeof fieldErrors.value = {};
  if (setupMode.value && !fullName.value.trim()) {
    errors.fullName = t("setup.requiredFullName");
  }
  if (!username.value.trim()) {
    errors.username = t("login.requiredUsername");
  }
  if (!password.value) {
    errors.password = t("login.requiredPassword");
  }
  if (errors.username || errors.password || errors.fullName) {
    fieldErrors.value = errors;
    return;
  }

  submitting.value = true;
  try {
    // Keep the loader up while credentials are verified and the destination
    // screen is mounted, so the login page never flashes during navigation.
    await loader.runSwitch({
      restoreFocus: false,
      apply: async () => {
        if (setupMode.value) {
          await invoke("setup_admin", {
            username: username.value.trim(),
            password: password.value,
            fullName: fullName.value.trim(),
          });
          setupMode.value = false;
          await auth.login(username.value.trim(), password.value);
        } else {
          await auth.login(username.value.trim(), password.value);
        }
        if (auth.user?.mustChangePassword) {
          mustChangeAfterLogin.value = true;
          await router.push({ name: "change-password" });
        } else {
          await router.push(auth.user?.roleName === "Cashier" ? "/checkout" : "/");
        }
      },
    });
  } catch (e) {
    error.value = e instanceof Error ? e.message : String(e);
    authFailed.value = !setupMode.value;
  } finally {
    submitting.value = false;
  }
}

init();
</script>
