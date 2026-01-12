<template>
  <NavBar />
  <div class="history-page">
    <!-- Welcome Header -->
    <div class="welcome-header">
      <h1>Transaction History</h1>
      <div class="time-weather">
        <div class="current-time">
          <span class="time">{{ currentTime }}</span>
          <span class="date">{{ currentDate }}</span>
        </div>
      </div>
    </div>

    <!-- Search Bar -->
    <div class="search-bar">
      <div class="search-input">
        <span class="search-icon">🔍</span>
        <input 
          type="text" 
          v-model="searchQuery" 
          placeholder="Type here to search..."
          class="search-field"
          @keyup.enter="performSearch"
        >
        <button v-if="searchQuery" class="clear-search" @click="clearSearch">
          ✕
        </button>
      </div>
    </div>

    <!-- Filters -->
    <div class="filters-section">
      <div class="filter-buttons">
        <button 
          class="filter-btn" 
          :class="{ active: activeFilter === 'all' }"
          @click="setFilter('all')"
        >
          All Transactions
        </button>
        <button 
          class="filter-btn" 
          :class="{ active: activeFilter === 'income' }"
          @click="setFilter('income')"
        >
          💰 Income Only
        </button>
        <button 
          class="filter-btn" 
          :class="{ active: activeFilter === 'expense' }"
          @click="setFilter('expense')"
        >
          💸 Expense Only
        </button>
      </div>
      
      <div class="period-filter">
        <select v-model="selectedPeriod" class="period-select" @change="filterByPeriod">
          <option value="all">All Time</option>
          <option value="today">Today</option>
          <option value="week">This Week</option>
          <option value="month">This Month</option>
          <option value="year">This Year</option>
        </select>
      </div>
    </div>

    <!-- Loading State -->
    <div v-if="isLoading" class="loading">
      <div class="loading-spinner"></div>
      <p>Loading transactions...</p>
    </div>

    <!-- No Data State -->
    <div v-else-if="groupedTransactions.length === 0" class="no-data">
      <div class="no-data-icon">📊</div>
      <h3>No Transactions Yet</h3>
      <p>Start adding income and expenses to see your history here.</p>
      <button class="btn-primary" @click="goToHome">Go to Home</button>
    </div>

    <!-- Transactions by Month -->
    <div v-else class="transactions-by-month">
      <div 
        v-for="monthGroup in groupedTransactions" 
        :key="monthGroup.monthKey"
        class="month-section"
      >
        <div class="month-header">
          <h3 class="month-title">{{ monthGroup.monthName }} {{ monthGroup.year }}</h3>
          <div class="month-summary">
            <span class="income-total">
              💰 +{{ formatCurrency(monthGroup.totalIncome) }}
            </span>
            <span class="expense-total">
              💸 -{{ formatCurrency(monthGroup.totalExpense) }}
            </span>
            <span class="balance-total" :class="{
              positive: monthGroup.netBalance > 0,
              negative: monthGroup.netBalance < 0,
              zero: monthGroup.netBalance === 0
            }">
              📊 {{ formatCurrency(Math.abs(monthGroup.netBalance)) }}
              {{ monthGroup.netBalance >= 0 ? 'Surplus' : 'Deficit' }}
            </span>
          </div>
        </div>

        <!-- Daily Transactions -->
        <div 
          v-for="dayGroup in monthGroup.days" 
          :key="dayGroup.dayKey"
          class="day-section"
        >
          <div class="day-header">
            <h4 class="day-title">{{ dayGroup.dayName }}</h4>
            <span class="day-date">{{ dayGroup.date }}</span>
            <span class="day-count">{{ dayGroup.transactions.length }} transactions</span>
          </div>

          <div class="transactions-list">
            <div 
              v-for="transaction in dayGroup.transactions" 
              :key="transaction.id"
              class="transaction-item"
              :class="{
                'income-item': transaction.type === 'income',
                'expense-item': transaction.type === 'expense'
              }"
            >
              <div class="transaction-icon">
                <span v-if="transaction.type === 'income'">💰</span>
                <span v-else-if="transaction.type === 'expense'">
                  {{ getCategoryEmoji(transaction.category) }}
                </span>
              </div>

              <div class="transaction-details">
                <div class="transaction-header">
                  <h4 class="transaction-title">
                    {{ transaction.title }}
                    <span class="transaction-type" :class="transaction.type">
                      {{ transaction.type === 'income' ? 'INCOME' : 'EXPENSE' }}
                    </span>
                    <span v-if="transaction.type === 'income'" class="payment-method">
                      {{ getPaymentMethodEmoji(transaction.payMethod) }}
                      {{ getPaymentMethodName(transaction.payMethod) }}
                    </span>
                    <span v-else class="category">
                      {{ getCategoryName(transaction.category) }}
                    </span>
                  </h4>
                  <div class="transaction-amount" :class="transaction.type">
                    {{ transaction.type === 'income' ? '+' : '-' }}
                    {{ formatCurrency(transaction.amount) }}
                  </div>
                </div>

                <div class="transaction-meta">
                  <span class="meta-item">
                    🕒 {{ formatTime(transaction.createdAt) }}
                  </span>
                  <span v-if="transaction.source" class="meta-item source">
                    📍 {{ transaction.source }}
                  </span>
                  <span v-if="transaction.note" class="meta-item note">
                    📝 {{ transaction.note }}
                  </span>
                </div>
              </div>

              <div class="transaction-actions">
                <button 
                  v-if="transaction.type === 'expense'"
                  class="btn-delete"
                  @click="deleteTransaction(transaction)"
                  title="Delete transaction"
                >
                  🗑️
                </button>
                <button 
                  class="btn-view"
                  @click="viewTransaction(transaction)"
                  title="View details"
                >
                  👁️
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Statistics Summary -->
    <div v-if="groupedTransactions.length > 0" class="statistics-summary">
      <h3>📈 Statistics Summary</h3>
      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-header">
            <span class="stat-icon">📅</span>
            <span class="stat-title">Period</span>
          </div>
          <div class="stat-value">{{ stats.period }}</div>
          <div class="stat-detail">{{ stats.totalTransactions }} transactions</div>
        </div>

        <div class="stat-card income-stat">
          <div class="stat-header">
            <span class="stat-icon">💰</span>
            <span class="stat-title">Total Income</span>
          </div>
          <div class="stat-value">+{{ formatCurrency(stats.totalIncome) }}</div>
          <div class="stat-detail">{{ stats.incomeCount }} records</div>
        </div>

        <div class="stat-card expense-stat">
          <div class="stat-header">
            <span class="stat-icon">💸</span>
            <span class="stat-title">Total Expense</span>
          </div>
          <div class="stat-value">-{{ formatCurrency(stats.totalExpense) }}</div>
          <div class="stat-detail">{{ stats.expenseCount }} transactions</div>
        </div>

        <div class="stat-card balance-stat" :class="{
          positive: stats.netBalance > 0,
          negative: stats.netBalance < 0
        }">
          <div class="stat-header">
            <span class="stat-icon">⚖️</span>
            <span class="stat-title">Net Balance</span>
          </div>
          <div class="stat-value">{{ formatCurrency(Math.abs(stats.netBalance)) }}</div>
          <div class="stat-detail">
            {{ stats.netBalance >= 0 ? 'Surplus' : 'Deficit' }}
          </div>
        </div>
      </div>
    </div>

    <!-- Transaction Detail Modal -->
    <div v-if="showTransactionModal" class="modal-overlay" @click="closeTransactionModal">
      <div class="modal-content detail-modal" @click.stop>
        <div class="modal-header">
          <h3>Transaction Details</h3>
          <button class="close-btn" @click="closeTransactionModal">×</button>
        </div>
        
        <div class="modal-body">
          <div v-if="selectedTransaction" class="transaction-detail">
            <div class="detail-header" :class="selectedTransaction.type">
              <div class="detail-icon">
                <span v-if="selectedTransaction.type === 'income'">💰</span>
                <span v-else>{{ getCategoryEmoji(selectedTransaction.category) }}</span>
              </div>
              <div class="detail-title">
                <h4>{{ selectedTransaction.title }}</h4>
                <span class="detail-type" :class="selectedTransaction.type">
                  {{ selectedTransaction.type === 'income' ? 'INCOME' : 'EXPENSE' }}
                </span>
              </div>
              <div class="detail-amount" :class="selectedTransaction.type">
                {{ selectedTransaction.type === 'income' ? '+' : '-' }}
                {{ formatCurrency(selectedTransaction.amount) }}
              </div>
            </div>

            <div class="detail-info">
              <div class="info-row">
                <span class="info-label">Date & Time:</span>
                <span class="info-value">
                  {{ formatDateTime(selectedTransaction.createdAt) }}
                </span>
              </div>

              <div v-if="selectedTransaction.type === 'income'" class="info-row">
                <span class="info-label">Source:</span>
                <span class="info-value">{{ selectedTransaction.source || 'Not specified' }}</span>
              </div>

              <div v-if="selectedTransaction.type === 'expense'" class="info-row">
                <span class="info-label">Category:</span>
                <span class="info-value">
                  {{ getCategoryEmoji(selectedTransaction.category) }}
                  {{ getCategoryName(selectedTransaction.category) }}
                </span>
              </div>

              <div class="info-row">
                <span class="info-label">Payment Method:</span>
                <span class="info-value">
                  {{ getPaymentMethodEmoji(selectedTransaction.payMethod) }}
                  {{ getPaymentMethodName(selectedTransaction.payMethod) }}
                </span>
              </div>

              <div v-if="selectedTransaction.note" class="info-row">
                <span class="info-label">Note:</span>
                <span class="info-value note">{{ selectedTransaction.note }}</span>
              </div>

              <div class="info-row">
                <span class="info-label">Transaction ID:</span>
                <span class="info-value id">{{ selectedTransaction.id.slice(0, 8) }}...</span>
              </div>
            </div>

            <div class="detail-actions">
              <button 
                v-if="selectedTransaction.type === 'expense'"
                class="btn-danger"
                @click="confirmDeleteTransaction"
              >
                🗑️ Delete Transaction
              </button>
              <button class="btn-secondary" @click="closeTransactionModal">
                Close
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
// ==================== IMPORTS ====================
import { useAuth } from "@/composables/useAuth.js";
import { useIncome } from "@/composables/useIncome.js";
import { useExpenses } from "@/composables/useExpenses.js";
import { useCategories } from "@/composables/useCategories.js";
import NavBar from "@/components/NavBar.vue";
import { ref, computed, onMounted, onUnmounted, watch } from "vue";
import { useRouter } from "vue-router";

// ==================== ROUTER ====================
const router = useRouter();

// ==================== COMPOSABLES ====================
const { user } = useAuth();

const {
  totalIncome,
  loading: incomeLoading,
  incomeHistory,
  cleanup: cleanupIncome,
} = useIncome(user);

const {
  expenses,
  loading: expensesLoading,
  deleteExpense,
  cleanup: cleanupExpenses,
} = useExpenses(user, totalIncome);

const {
  formatCurrency,
  formatDate,
  formatRelativeTime,
  getCategoryEmoji,
  getCategoryName,
  getCategoryColor,
  getPaymentMethodName,
  getPaymentMethodEmoji,
  categories,
  paymentMethods,
} = useCategories();

// ==================== UI STATE ====================
const isLoading = ref(true);
const searchQuery = ref('');
const activeFilter = ref('all');
const selectedPeriod = ref('all');
const showTransactionModal = ref(false);
const selectedTransaction = ref(null);
const currentTime = ref('');
const currentDate = ref('');

// ==================== COMPUTED ====================
// Combine income and expense transactions
const allTransactions = computed(() => {
  const incomeTrans = incomeHistory.value.map(income => ({
    id: income.id,
    type: 'income',
    title: income.source || 'Additional Income',
    amount: income.amount || 0,
    source: income.source,
    note: income.note,
    payMethod: income.payMethod,
    category: null,
    createdAt: income.createdAt,
    monthKey: getMonthKey(income.createdAt),
    dayKey: getDayKey(income.createdAt),
  }));

  const expenseTrans = expenses.value.map(expense => ({
    id: expense.id,
    type: 'expense',
    title: expense.note || 'Expense',
    amount: expense.amount || 0,
    source: null,
    note: expense.note,
    payMethod: expense.payMethod,
    category: expense.category,
    createdAt: expense.createdAt,
    monthKey: getMonthKey(expense.createdAt),
    dayKey: getDayKey(expense.createdAt),
  }));

  return [...incomeTrans, ...expenseTrans].sort((a, b) => 
    new Date(b.createdAt) - new Date(a.createdAt)
  );
});

// Filter transactions based on active filter
const filteredTransactions = computed(() => {
  let filtered = allTransactions.value;

  // Filter by type
  if (activeFilter.value === 'income') {
    filtered = filtered.filter(t => t.type === 'income');
  } else if (activeFilter.value === 'expense') {
    filtered = filtered.filter(t => t.type === 'expense');
  }

  // Filter by period
  if (selectedPeriod.value !== 'all') {
    const now = new Date();
    filtered = filtered.filter(t => {
      const transDate = new Date(t.createdAt);
      switch (selectedPeriod.value) {
        case 'today':
          return isSameDay(transDate, now);
        case 'week':
          const weekStart = new Date(now);
          weekStart.setDate(now.getDate() - now.getDay());
          return transDate >= weekStart;
        case 'month':
          return transDate.getMonth() === now.getMonth() && 
                 transDate.getFullYear() === now.getFullYear();
        case 'year':
          return transDate.getFullYear() === now.getFullYear();
        default:
          return true;
      }
    });
  }

  // Filter by search query
  if (searchQuery.value) {
    const query = searchQuery.value.toLowerCase();
    filtered = filtered.filter(t => 
      t.title.toLowerCase().includes(query) ||
      (t.note && t.note.toLowerCase().includes(query)) ||
      (t.source && t.source.toLowerCase().includes(query)) ||
      t.amount.toString().includes(query)
    );
  }

  return filtered;
});

// Group transactions by month and day
const groupedTransactions = computed(() => {
  const groups = {};
  
  filteredTransactions.value.forEach(transaction => {
    const date = new Date(transaction.createdAt);
    const monthKey = getMonthKey(date);
    const dayKey = getDayKey(date);
    
    if (!groups[monthKey]) {
      groups[monthKey] = {
        monthKey,
        monthName: date.toLocaleDateString('en-US', { month: 'long' }),
        year: date.getFullYear(),
        totalIncome: 0,
        totalExpense: 0,
        netBalance: 0,
        days: {}
      };
    }
    
    if (!groups[monthKey].days[dayKey]) {
      groups[monthKey].days[dayKey] = {
        dayKey,
        dayName: date.toLocaleDateString('en-US', { weekday: 'long' }),
        date: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        transactions: []
      };
    }
    
    // Add transaction to day
    groups[monthKey].days[dayKey].transactions.push(transaction);
    
    // Update month totals
    if (transaction.type === 'income') {
      groups[monthKey].totalIncome += transaction.amount;
      groups[monthKey].netBalance += transaction.amount;
    } else {
      groups[monthKey].totalExpense += transaction.amount;
      groups[monthKey].netBalance -= transaction.amount;
    }
  });
  
  // Convert to array and sort by date (newest first)
  return Object.values(groups)
    .map(month => ({
      ...month,
      days: Object.values(month.days)
        .sort((a, b) => new Date(b.transactions[0].createdAt) - new Date(a.transactions[0].createdAt))
    }))
    .sort((a, b) => {
      const dateA = new Date(a.year, getMonthIndex(a.monthName));
      const dateB = new Date(b.year, getMonthIndex(b.monthName));
      return dateB - dateA;
    });
});

// Statistics
const stats = computed(() => {
  const incomeTrans = filteredTransactions.value.filter(t => t.type === 'income');
  const expenseTrans = filteredTransactions.value.filter(t => t.type === 'expense');
  
  const totalIncome = incomeTrans.reduce((sum, t) => sum + t.amount, 0);
  const totalExpense = expenseTrans.reduce((sum, t) => sum + t.amount, 0);
  const netBalance = totalIncome - totalExpense;
  
  let period = 'All Time';
  switch (selectedPeriod.value) {
    case 'today':
      period = 'Today';
      break;
    case 'week':
      period = 'This Week';
      break;
    case 'month':
      period = 'This Month';
      break;
    case 'year':
      period = 'This Year';
      break;
  }
  
  return {
    period,
    totalTransactions: filteredTransactions.value.length,
    incomeCount: incomeTrans.length,
    expenseCount: expenseTrans.length,
    totalIncome,
    totalExpense,
    netBalance
  };
});

// ==================== UTILITY FUNCTIONS ====================
const getMonthKey = (date) => {
  const d = new Date(date);
  return `${d.getFullYear()}-${d.getMonth()}`;
};

const getDayKey = (date) => {
  const d = new Date(date);
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
};

const getMonthIndex = (monthName) => {
  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];
  return months.indexOf(monthName);
};

const isSameDay = (date1, date2) => {
  return date1.getDate() === date2.getDate() &&
         date1.getMonth() === date2.getMonth() &&
         date1.getFullYear() === date2.getFullYear();
};

const formatTime = (date) => {
  const d = new Date(date);
  return d.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  });
};

const formatDateTime = (date) => {
  const d = new Date(date);
  return d.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  });
};

// ==================== PAGE FUNCTIONS ====================
const setFilter = (filter) => {
  activeFilter.value = filter;
};

const filterByPeriod = () => {
  // Filtering is handled by computed property
};

const performSearch = () => {
  // Search is handled by computed property
};

const clearSearch = () => {
  searchQuery.value = '';
};

const viewTransaction = (transaction) => {
  selectedTransaction.value = transaction;
  showTransactionModal.value = true;
};

const closeTransactionModal = () => {
  showTransactionModal.value = false;
  selectedTransaction.value = null;
};

const confirmDeleteTransaction = async () => {
  if (!selectedTransaction.value) return;
  
  if (confirm(`Are you sure you want to delete this ${selectedTransaction.value.type}?`)) {
    try {
      if (selectedTransaction.value.type === 'expense') {
        await deleteExpense(selectedTransaction.value.id);
        alert('✅ Expense deleted successfully!');
      } else {
        // For income, we could implement delete functionality if needed
        alert('ℹ️ Income records cannot be deleted for accounting integrity.');
      }
      closeTransactionModal();
    } catch (error) {
      alert('❌ Failed to delete transaction: ' + error.message);
    }
  }
};

const deleteTransaction = async (transaction) => {
  if (transaction.type === 'expense') {
    if (confirm('Are you sure you want to delete this expense?')) {
      try {
        await deleteExpense(transaction.id);
        alert('✅ Expense deleted successfully!');
      } catch (error) {
        alert('❌ Failed to delete expense: ' + error.message);
      }
    }
  } else {
    alert('ℹ️ Income records cannot be deleted.');
  }
};

const goToHome = () => {
  router.push('/');
};

// ==================== TIME FUNCTIONS ====================
const updateDateTime = () => {
  const now = new Date();
  
  // Format time
  currentTime.value = now.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  });
  
  // Format date
  currentDate.value = now.toLocaleDateString('en-US', {
    month: 'numeric',
    day: 'numeric',
    year: 'numeric'
  });
};

// ==================== LIFECYCLE HOOKS ====================
onMounted(() => {
  updateDateTime();
  setInterval(updateDateTime, 60000);
  
  // Set loading state
  setTimeout(() => {
    isLoading.value = false;
  }, 1000);
});

onUnmounted(() => {
  cleanupIncome();
  cleanupExpenses();
});

// Watch for loading states
watch([incomeLoading, expensesLoading], ([incomeLoad, expenseLoad]) => {
  if (!incomeLoad && !expenseLoad) {
    isLoading.value = false;
  }
});
</script>

<style scoped>
.history-page {
  padding: 20px;
  max-width: 1200px;
  margin: auto;
}

/* Welcome Header */
.welcome-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
  flex-wrap: wrap;
  gap: 15px;
}

.welcome-header h1 {
  margin: 0;
  font-size: 28px;
  color: #1f2937;
  font-weight: 700;
}

.time-weather {
  display: flex;
  align-items: center;
  gap: 20px;
  background: #f8fafc;
  padding: 10px 20px;
  border-radius: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
}


.current-time {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
}

.time {
  font-size: 16px;
  font-weight: 700;
  color: #1f2937;
}

.date {
  font-size: 12px;
  color: #6b7280;
}

/* Search Bar */
.search-bar {
  margin-bottom: 20px;
}

.search-input {
  position: relative;
  display: flex;
  align-items: center;
  background: white;
  border: 2px solid #e5e7eb;
  border-radius: 12px;
  padding: 0 15px;
  transition: all 0.3s ease;
}

.search-input:focus-within {
  border-color: #4f46e5;
  box-shadow: 0 0 0 3px rgba(79, 70, 229, 0.1);
}

.search-icon {
  font-size: 18px;
  color: #9ca3af;
  margin-right: 10px;
}

.search-field {
  flex: 1;
  border: none;
  padding: 15px 0;
  font-size: 16px;
  outline: none;
  background: transparent;
  color: #1f2937;
}

.search-field::placeholder {
  color: #9ca3af;
}

.clear-search {
  background: none;
  border: none;
  color: #9ca3af;
  cursor: pointer;
  font-size: 18px;
  padding: 5px;
  margin-left: 10px;
}

.clear-search:hover {
  color: #6b7280;
}

/* Filters Section */
.filters-section {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 30px;
  flex-wrap: wrap;
  gap: 15px;
}

.filter-buttons {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.filter-btn {
  padding: 10px 20px;
  border: 2px solid #e5e7eb;
  background: white;
  border-radius: 8px;
  font-weight: 600;
  color: #6b7280;
  cursor: pointer;
  transition: all 0.3s ease;
}

.filter-btn:hover {
  background: #f9fafb;
  border-color: #d1d5db;
}

.filter-btn.active {
  background: #4f46e5;
  color: white;
  border-color: #4f46e5;
}

.period-filter {
  display: flex;
  align-items: center;
  gap: 10px;
}

.period-select {
  padding: 10px 15px;
  border: 2px solid #e5e7eb;
  border-radius: 8px;
  background: white;
  color: #374151;
  font-weight: 500;
  cursor: pointer;
  min-width: 150px;
}

.period-select:focus {
  outline: none;
  border-color: #4f46e5;
}

/* Loading State */
.loading {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 60px 20px;
  text-align: center;
}

.loading-spinner {
  width: 50px;
  height: 50px;
  border: 3px solid #e5e7eb;
  border-top-color: #4f46e5;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin-bottom: 20px;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.loading p {
  color: #6b7280;
  font-size: 16px;
}

/* No Data State */
.no-data {
  text-align: center;
  padding: 60px 20px;
  background: white;
  border-radius: 16px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.08);
  margin: 20px 0;
}

.no-data-icon {
  font-size: 60px;
  margin-bottom: 20px;
}

.no-data h3 {
  margin: 0 0 10px 0;
  color: #1f2937;
  font-size: 24px;
}

.no-data p {
  color: #6b7280;
  margin-bottom: 30px;
  font-size: 16px;
}

/* Transactions by Month */
.transactions-by-month {
  display: flex;
  flex-direction: column;
  gap: 30px;
}

.month-section {
  background: white;
  border-radius: 16px;
  overflow: hidden;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.08);
}

.month-header {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  padding: 20px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 15px;
}

.month-title {
  margin: 0;
  font-size: 20px;
  font-weight: 700;
}

.month-summary {
  display: flex;
  gap: 20px;
  align-items: center;
  flex-wrap: wrap;
}

.income-total, .expense-total, .balance-total {
  font-size: 14px;
  font-weight: 600;
  padding: 6px 12px;
  border-radius: 20px;
  background: rgba(255, 255, 255, 0.2);
  backdrop-filter: blur(10px);
}

.balance-total.positive {
  background: rgba(16, 185, 129, 0.3);
}

.balance-total.negative {
  background: rgba(239, 68, 68, 0.3);
}

.balance-total.zero {
  background: rgba(156, 163, 175, 0.3);
}

/* Day Section */
.day-section {
  padding: 20px;
  border-bottom: 1px solid #e5e7eb;
}

.day-section:last-child {
  border-bottom: none;
}

.day-header {
  display: flex;
  align-items: center;
  gap: 15px;
  margin-bottom: 15px;
  padding-bottom: 10px;
  border-bottom: 2px solid #f3f4f6;
  flex-wrap: wrap;
}

.day-title {
  margin: 0;
  font-size: 18px;
  color: #1f2937;
  font-weight: 600;
}

.day-date {
  color: #6b7280;
  font-size: 14px;
}

.day-count {
  background: #f3f4f6;
  color: #6b7280;
  padding: 4px 12px;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 600;
  margin-left: auto;
}

/* Transactions List */
.transactions-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.transaction-item {
  display: flex;
  align-items: center;
  gap: 15px;
  padding: 16px;
  background: #f8fafc;
  border-radius: 12px;
  border-left: 4px solid #e5e7eb;
  transition: all 0.3s ease;
  cursor: pointer;
}

.transaction-item:hover {
  background: #f1f5f9;
  transform: translateX(5px);
}

.transaction-item.income-item {
  border-left-color: #10b981;
}

.transaction-item.expense-item {
  border-left-color: #ef4444;
}

.transaction-icon {
  font-size: 24px;
  width: 40px;
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  background: white;
  border-radius: 50%;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.income-item .transaction-icon {
  background: #d1fae5;
  color: #059669;
}

.expense-item .transaction-icon {
  background: #fee2e2;
  color: #dc2626;
}

.transaction-details {
  flex: 1;
  min-width: 0;
}

.transaction-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 15px;
  margin-bottom: 8px;
  flex-wrap: wrap;
}

.transaction-title {
  margin: 0;
  font-size: 16px;
  color: #1f2937;
  font-weight: 600;
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.transaction-type {
  font-size: 10px;
  font-weight: 700;
  padding: 2px 8px;
  border-radius: 10px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.transaction-type.income {
  background: #d1fae5;
  color: #059669;
}

.transaction-type.expense {
  background: #fee2e2;
  color: #dc2626;
}

.payment-method, .category {
  font-size: 12px;
  color: #6b7280;
  background: #f3f4f6;
  padding: 2px 8px;
  border-radius: 10px;
}

.transaction-amount {
  font-size: 18px;
  font-weight: 700;
  flex-shrink: 0;
}

.transaction-amount.income {
  color: #059669;
}

.transaction-amount.expense {
  color: #dc2626;
}

.transaction-meta {
  display: flex;
  align-items: center;
  gap: 16px;
  color: #6b7280;
  font-size: 13px;
  flex-wrap: wrap;
}

.meta-item {
  display: flex;
  align-items: center;
  gap: 4px;
}

.meta-item.source, .meta-item.note {
  background: #f3f4f6;
  padding: 2px 8px;
  border-radius: 6px;
}

.transaction-actions {
  display: flex;
  gap: 8px;
  opacity: 0;
  transition: opacity 0.3s ease;
}

.transaction-item:hover .transaction-actions {
  opacity: 1;
}

.btn-delete, .btn-view {
  background: none;
  border: none;
  font-size: 16px;
  cursor: pointer;
  padding: 8px;
  border-radius: 8px;
  transition: all 0.3s ease;
}

.btn-delete {
  color: #ef4444;
}

.btn-delete:hover {
  background: #fee2e2;
}

.btn-view {
  color: #6b7280;
}

.btn-view:hover {
  background: #f3f4f6;
}

/* Statistics Summary */
.statistics-summary {
  margin-top: 40px;
  padding: 30px;
  background: white;
  border-radius: 16px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.08);
}

.statistics-summary h3 {
  margin: 0 0 20px 0;
  color: #1f2937;
  font-size: 20px;
  display: flex;
  align-items: center;
  gap: 10px;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 20px;
}

.stat-card {
  background: #f8fafc;
  padding: 20px;
  border-radius: 12px;
  border-left: 4px solid #e5e7eb;
}

.income-stat {
  border-left-color: #10b981;
}

.expense-stat {
  border-left-color: #ef4444;
}

.balance-stat.positive {
  border-left-color: #10b981;
}

.balance-stat.negative {
  border-left-color: #ef4444;
}

.stat-header {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 10px;
}

.stat-icon {
  font-size: 20px;
}

.stat-title {
  font-size: 14px;
  color: #6b7280;
  font-weight: 600;
}

.stat-value {
  font-size: 24px;
  font-weight: 700;
  color: #1f2937;
  margin-bottom: 5px;
}

.stat-detail {
  font-size: 13px;
  color: #6b7280;
}

/* Transaction Detail Modal */
.detail-modal {
  max-width: 500px;
}

.transaction-detail {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.detail-header {
  display: flex;
  align-items: center;
  gap: 15px;
  padding: 20px;
  border-radius: 12px;
  margin-bottom: 10px;
}

.detail-header.income {
  background: linear-gradient(135deg, #d1fae5, #a7f3d0);
}

.detail-header.expense {
  background: linear-gradient(135deg, #fee2e2, #fecaca);
}

.detail-icon {
  font-size: 40px;
  width: 60px;
  height: 60px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: white;
  border-radius: 50%;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.detail-title {
  flex: 1;
}

.detail-title h4 {
  margin: 0 0 5px 0;
  font-size: 18px;
  color: #1f2937;
}

.detail-amount {
  font-size: 24px;
  font-weight: 700;
}

.detail-amount.income {
  color: #059669;
}

.detail-amount.expense {
  color: #dc2626;
}

.detail-info {
  display: flex;
  flex-direction: column;
  gap: 15px;
}

.info-row {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  padding: 12px 0;
  border-bottom: 1px solid #e5e7eb;
}

.info-row:last-child {
  border-bottom: none;
}

.info-label {
  font-weight: 600;
  color: #374151;
  font-size: 14px;
}

.info-value {
  text-align: right;
  color: #6b7280;
  font-size: 14px;
  max-width: 60%;
}

.info-value.note {
  background: #f3f4f6;
  padding: 8px;
  border-radius: 8px;
  font-style: italic;
}

.info-value.id {
  font-family: monospace;
  background: #f3f4f6;
  padding: 4px 8px;
  border-radius: 4px;
}

.detail-actions {
  display: flex;
  gap: 12px;
  margin-top: 20px;
}

.btn-danger {
  background: #fee2e2;
  color: #dc2626;
  border: 2px solid #fecaca;
  padding: 12px 20px;
  border-radius: 8px;
  font-weight: 600;
  cursor: pointer;
  flex: 1;
  transition: all 0.3s ease;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
}

.btn-danger:hover {
  background: #fecaca;
}

.btn-secondary {
  background: #f3f4f6;
  color: #374151;
  border: 2px solid #e5e7eb;
  padding: 12px 20px;
  border-radius: 8px;
  font-weight: 600;
  cursor: pointer;
  flex: 1;
  transition: all 0.3s ease;
}

.btn-secondary:hover {
  background: #e5e7eb;
}

/* Modal Styles */
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.modal-content {
  background: white;
  border-radius: 16px;
  width: 90%;
  max-width: 500px;
  max-height: 90vh;
  overflow-y: auto;
}

.modal-header {
  padding: 20px;
  border-bottom: 1px solid #e5e7eb;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.modal-header h3 {
  margin: 0;
  font-size: 20px;
  color: #1f2937;
}

.close-btn {
  background: none;
  border: none;
  font-size: 24px;
  cursor: pointer;
  color: #6b7280;
  padding: 5px;
}

.close-btn:hover {
  color: #374151;
}

.modal-body {
  padding: 20px;
}

/* Responsive Design */
@media (max-width: 768px) {
  .history-page {
    padding: 15px;
  }

  .welcome-header {
    flex-direction: column;
    align-items: stretch;
    gap: 15px;
  }

  .time-weather {
    justify-content: space-between;
  }

  .filters-section {
    flex-direction: column;
    align-items: stretch;
  }

  .filter-buttons {
    justify-content: center;
  }

  .month-header {
    flex-direction: column;
    align-items: stretch;
    gap: 10px;
  }

  .month-summary {
    justify-content: center;
  }

  .transaction-header {
    flex-direction: column;
    align-items: stretch;
    gap: 10px;
  }

  .transaction-amount {
    align-self: flex-end;
  }

  .transaction-actions {
    opacity: 1;
  }

  .stats-grid {
    grid-template-columns: 1fr;
  }

  .info-row {
    flex-direction: column;
    gap: 5px;
  }

  .info-value {
    text-align: left;
    max-width: 100%;
  }

  .detail-actions {
    flex-direction: column;
  }
}
</style>