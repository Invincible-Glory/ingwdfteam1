<template>
  <NavBar />
  <div class="login-container">
    <div class="login-card">
      
      <!-- Tabs (Login/Signup style) -->
      <div class="tabs-wrapper">
        <div class="tabs">
          <button
            :class="{ active: !isEdit }"
            @click="setIsEdit(false)"
            class="tab"
          >
            Create Account
          </button>
          <button
            :class="{ active: isEdit }"
            @click="setIsEdit(true)"
            class="tab"
          >
            Edit Account
          </button>
        </div>
      </div>

      <!-- Main Content -->
      <div class="login-content">
        <h1 class="login-title">{{ isEdit ? 'Edit Account' : 'Create Account' }}</h1>
        <p class="login-subtitle">Enter Account name</p>

        <!-- Form -->
        <form @submit.prevent="handleSubmit" class="login-form">
          <div class="form-group">
            <div class="input-wrapper">
              <input
                type="text"
                v-model="accName"
                placeholder="Enter Account Name"
                :class="{ 'input-error': hasError }"
                class="login-input"
                @blur="validateName"
              />
            </div>
           
            <p v-if="hasError" class="error-message">
              {{ errorMessage }}
            </p>
          </div>

          <!-- Login Button -->
          <button
            type="submit"
            :disabled="!isValid || isSubmitting"
            class="login-button"
          >
            <span v-if="isSubmitting" class="loading-spinner"></span>
            <span v-else>{{ isEdit ? 'Update' : 'Add' }}</span>
          </button>

          <!-- Cancel Link -->
          <button type="button" @click="handleCancel" class="cancel-link">
            Cancel
          </button>
        </form>

        <!-- Success Message -->
        <div v-if="submitted" class="success-message">
          <p class="success-text">
            Account "{{ accName }}" has been successfully
            {{ isEdit ? 'updated' : 'added' }}!
          </p>
          <button @click="resetForm" class="reset-button">Reset</button>
        </div>

        <!-- Footer Text -->
        <div class="login-footer">
          <p>Manage your financial accounts easily</p>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import NavBar from '@/components/NavBar.vue'

const isEdit = ref(false)
const accName = ref('')
const submitted = ref(false)
const isSubmitting = ref(false)

// Form Validation 
const hasError = ref(false)
const errorMessage = ref('')

const validateName = () => {
  const name = accName.value.trim()

  if (name === '') {
    hasError.value = true
    errorMessage.value = 'Name is required'
    return false
  }

  if (name.length < 3) {
    hasError.value = true
    errorMessage.value = 'Name must be at least 3 characters long'
    return false
  }

  if (name.length > 50) {
    hasError.value = true
    errorMessage.value = 'Name cannot exceed 50 characters'
    return false
  }

  hasError.value = false
  errorMessage.value = ''
  return true
}

const isValid = computed(() => {
  return accName.value.trim().length >= 3 &&
         accName.value.trim().length <= 50
})

const setIsEdit = (edit) => {
  isEdit.value = edit
  resetForm()
}

const handleSubmit = () => {
  if (!validateName()) return

  isSubmitting.value = true

  setTimeout(() => {
    console.log('Submitted Account Name:', accName.value.trim())
    submitted.value = true
    isSubmitting.value = false
  }, 800)
}

const handleCancel = () => {
  resetForm()
}

const resetForm = () => {
  accName.value = ''
  submitted.value = false
  hasError.value = false
  errorMessage.value = ''
}
</script>

<style scoped>
.login-container {
  min-height: 100vh;
  background: linear-gradient(135deg, #e7b8dd 0%, #caa0f3 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, sans-serif;
  padding: 20px;
}

.login-card {
  background: rgba(255, 255, 255, 0.95);
  border-radius: 20px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
  width: 100%;
  max-width: 400px;
  overflow: hidden;
  backdrop-filter: blur(10px);
}

.tabs-wrapper {
  padding: 20px 20px 0;
}

.tabs {
  display: flex;
  background: #f8fafc;
  border-radius: 12px;
  padding: 4px;
  margin-bottom: 10px;
}

.tab {
  flex: 1;
  padding: 12px;
  text-align: center;
  background: transparent;
  border: none;
  font-size: 14px;
  font-weight: 600;
  color: #64748b;
  cursor: pointer;
  transition: all 0.3s ease;
  border-radius: 8px;
}

.tab:hover {
  background: rgba(99, 91, 255, 0.1);
}

.tab.active {
  background: #4f46e5;
  color: white;
  box-shadow: 0 2px 8px rgba(79, 70, 229, 0.4);
}

.login-content {
  padding: 30px;
}

.login-title {
  font-size: 28px;
  font-weight: 700;
  color: #1e293b;
  margin: 0 0 8px 0;
  text-align: center;
}

.login-subtitle {
  color: #64748b;
  text-align: center;
  margin-bottom: 30px;
  font-size: 14px;
  font-weight: 500;
}

.login-form {
  margin-bottom: 30px;
}

.form-group {
  margin-bottom: 24px;
}

.input-wrapper {
  position: relative;
}

.login-input {
  width: 100%;
  padding: 16px;
  font-size: 15px;
  border: 2px solid #e2e8f0;
  border-radius: 12px;
  background: #f8fafc;
  transition: all 0.3s ease;
  color: #1e293b;
  font-weight: 500;
}

.login-input::placeholder {
  color: #94a3b8;
}

.login-input:focus {
  outline: none;
  border-color: #4f46e5;
  background: white;
  box-shadow: 0 0 0 4px rgba(79, 70, 229, 0.1);
}

.login-input.input-error {
  border-color: #ef4444;
  background: #fef2f2;
}

.login-input.input-error:focus {
  border-color: #ef4444;
  box-shadow: 0 0 0 4px rgba(239, 68, 68, 0.1);
}

.error-message {
  color: #ef4444;
  font-size: 13px;
  margin-top: 8px;
  margin-left: 4px;
  font-weight: 500;
}

.login-button {
  width: 100%;
  padding: 16px;
  background: linear-gradient(135deg, #4f46e5, #7c3aed);
  color: white;
  border: none;
  border-radius: 12px;
  font-size: 16px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s ease;
  margin-bottom: 16px;
  position: relative;
  overflow: hidden;
}

.login-button:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 10px 25px rgba(79, 70, 229, 0.3);
}

.login-button:active:not(:disabled) {
  transform: translateY(0);
}

.login-button:disabled {
  background: #cbd5e1;
  cursor: not-allowed;
  transform: none;
  box-shadow: none;
}

.loading-spinner {
  display: inline-block;
  width: 20px;
  height: 20px;
  border: 2px solid rgba(255, 255, 255, 0.3);
  border-top-color: white;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.cancel-link {
  width: 100%;
  padding: 16px;
  background: transparent;
  color: #64748b;
  border: none;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: color 0.3s ease;
  text-align: center;
}

.cancel-link:hover {
  color: #4f46e5;
}

.success-message {
  background: #f0f9ff;
  border: 2px solid #dbeafe;
  border-radius: 12px;
  padding: 20px;
  text-align: center;
  margin-bottom: 20px;
  animation: slideIn 0.3s ease;
}

@keyframes slideIn {
  from {
    opacity: 0;
    transform: translateY(-10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.success-text {
  color: #1d4ed8;
  margin: 0 0 12px 0;
  font-size: 14px;
  font-weight: 500;
}

.reset-button {
  background: #4f46e5;
  color: white;
  border: none;
  padding: 10px 20px;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s ease;
}

.reset-button:hover {
  background: #4338ca;
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(79, 70, 229, 0.3);
}

.login-footer {
  text-align: center;
  padding-top: 20px;
  border-top: 1px solid #e2e8f0;
}

.login-footer p {
  color: #64748b;
  font-size: 13px;
  margin: 0;
  font-weight: 500;
}

/* Responsive Design */
@media (max-width: 480px) {
  .login-container {
    padding: 10px;
  }
  
  .login-card {
    border-radius: 16px;
  }
  
  .login-content {
    padding: 20px;
  }
  
  .login-title {
    font-size: 24px;
  }
}
</style>