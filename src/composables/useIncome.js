import { ref, watch, onUnmounted } from 'vue'
import { db } from '@/firebase/config'
import { 
  doc, 
  getDoc, 
  setDoc, 
  updateDoc, 
  onSnapshot,
  collection,
  addDoc,
  query,
  orderBy,
  serverTimestamp 
} from 'firebase/firestore'

export const useIncome = (user) => {
  const totalIncome = ref(0)
  const loading = ref(true)
  const error = ref(null)
  const lastUpdated = ref(null)
  const incomeHistory = ref([])
  let unsubscribeIncome = null
  let unsubscribeHistory = null

  // Initialize real-time listener for income
  const initIncomeListener = () => {
    if (!user || !user.value) {
      resetIncome()
      return () => {}
    }

    const userId = user.value.uid
    const incomeDocRef = doc(db, 'users', userId, 'settings', 'income')
    
    unsubscribeIncome = onSnapshot(
      incomeDocRef,
      (docSnapshot) => {
        if (docSnapshot.exists()) {
          const data = docSnapshot.data()
          totalIncome.value = data.amount || 0
          lastUpdated.value = data.updatedAt?.toDate() || data.createdAt?.toDate() || new Date()
        } else {
          totalIncome.value = 0
          lastUpdated.value = null
        }
        loading.value = false
        error.value = null
      },
      (err) => {
        console.error('Income listener error:', err)
        error.value = err.message
        loading.value = false
        resetIncome()
      }
    )

    return unsubscribeIncome
  }

  // Initialize income history listener
  const initIncomeHistoryListener = () => {
    if (!user || !user.value) {
      incomeHistory.value = []
      return () => {}
    }

    const userId = user.value.uid
    const historyRef = collection(db, 'users', userId, 'incomeHistory')
    const q = query(historyRef, orderBy('createdAt', 'desc'))

    unsubscribeHistory = onSnapshot(
      q,
      (snapshot) => {
        incomeHistory.value = snapshot.docs.map((doc) => {
          const data = doc.data()
          return {
            id: doc.id,
            ...data,
            createdAt: data.createdAt?.toDate() || new Date(),
          }
        })
        console.log('Income history updated:', incomeHistory.value.length, 'records')
      },
      (err) => {
        console.error('Income history listener error:', err)
        incomeHistory.value = []
      }
    )

    return unsubscribeHistory
  }

  // Reset income state
  const resetIncome = () => {
    totalIncome.value = 0
    lastUpdated.value = null
    incomeHistory.value = []
    loading.value = false
  }

  // Set initial income with history record
  const setInitialIncome = async (amount) => {
    if (!user || !user.value) {
      throw new Error('User not authenticated')
    }

    loading.value = true
    error.value = null

    try {
      const userId = user.value.uid
      const amountNum = Number(amount)

      // Validation
      if (isNaN(amountNum)) {
        throw new Error('Please enter a valid number')
      }
      if (amountNum < 1000) {
        throw new Error('Minimum income is 1,000 MMK')
      }

      const incomeDocRef = doc(db, 'users', userId, 'settings', 'income')
      const historyRef = collection(db, 'users', userId, 'incomeHistory')
      const now = new Date()

      // Set income
      await setDoc(incomeDocRef, {
        amount: amountNum,
        createdAt: now,
        updatedAt: now
      })

      // Add to history
      await addDoc(historyRef, {
        amount: amountNum,
        type: 'initial',
        source: 'Initial Setup',
        payMethod: 'cash',
        note: 'Initial income setup',
        createdAt: serverTimestamp(),
        userId: userId
      })

      console.log('Initial income set:', amountNum)
      return true
    } catch (err) {
      console.error('Error setting initial income:', err)
      error.value = err.message
      throw err
    } finally {
      loading.value = false
    }
  }

  // Change income to new amount (replace, not add) with history record
  const changeIncome = async (newAmount) => {
    if (!user || !user.value) {
      throw new Error('User not authenticated')
    }

    loading.value = true
    error.value = null

    try {
      const userId = user.value.uid
      const amountNum = Number(newAmount)

      // Validation
      if (isNaN(amountNum)) {
        throw new Error('Please enter a valid number')
      }
      if (amountNum < 1000) {
        throw new Error('Minimum income is 1,000 MMK')
      }

      const incomeDocRef = doc(db, 'users', userId, 'settings', 'income')
      const historyRef = collection(db, 'users', userId, 'incomeHistory')
      const now = new Date()

      // Get current income to show difference
      const currentDoc = await getDoc(incomeDocRef)
      const currentIncome = currentDoc.exists() ? currentDoc.data().amount || 0 : 0
      const difference = amountNum - currentIncome

      // Update income
      await setDoc(incomeDocRef, {
        amount: amountNum,
        updatedAt: now
      }, { merge: true })

      // Add to history if there's a change
      if (difference !== 0) {
        await addDoc(historyRef, {
          amount: amountNum,
          previousAmount: currentIncome,
          difference: difference,
          type: 'change',
          source: 'Income Adjustment',
          payMethod: 'cash',
          note: difference > 0 
            ? `Income increased by ${difference.toLocaleString()} MMK`
            : `Income decreased by ${Math.abs(difference).toLocaleString()} MMK`,
          createdAt: serverTimestamp(),
          userId: userId
        })
      }

      console.log('Income changed from', currentIncome, 'to', amountNum)
      return { 
        success: true, 
        oldAmount: currentIncome, 
        newAmount: amountNum,
        difference: difference
      }
    } catch (err) {
      console.error('Error changing income:', err)
      error.value = err.message
      throw err
    } finally {
      loading.value = false
    }
  }

  // Add more income to existing amount with detailed history
  const addMoreIncome = async (additionalAmount, source = '', payMethod = 'cash', note = '') => {
    if (!user || !user.value) {
      throw new Error('User not authenticated')
    }

    loading.value = true
    error.value = null

    try {
      const userId = user.value.uid
      const amountNum = Number(additionalAmount)

      // Validation
      if (isNaN(amountNum) || amountNum <= 0) {
        throw new Error('Please enter a valid amount')
      }
      if (amountNum < 1000) {
        throw new Error('Minimum additional income is 1,000 MMK')
      }

      const incomeDocRef = doc(db, 'users', userId, 'settings', 'income')
      const historyRef = collection(db, 'users', userId, 'incomeHistory')
      const incomeDoc = await getDoc(incomeDocRef)

      if (incomeDoc.exists()) {
        const currentIncome = incomeDoc.data().amount || 0
        const newIncome = currentIncome + amountNum
        const now = new Date()

        // Update income
        await updateDoc(incomeDocRef, {
          amount: newIncome,
          updatedAt: now
        })

        // Add to history
        await addDoc(historyRef, {
          amount: amountNum,
          totalAfter: newIncome,
          type: 'additional',
          source: source || 'Additional Income',
          payMethod: payMethod,
          note: note,
          createdAt: serverTimestamp(),
          userId: userId
        })

        console.log('Income added:', amountNum, 'Total:', newIncome)
        return { 
          amount: amountNum, 
          oldTotal: currentIncome, 
          newTotal: newIncome 
        }
      } else {
        // If no income exists, create initial income
        await setInitialIncome(amountNum)
        return { 
          amount: amountNum, 
          oldTotal: 0, 
          newTotal: amountNum 
        }
      }
    } catch (err) {
      console.error('Error adding more income:', err)
      error.value = err.message
      throw err
    } finally {
      loading.value = false
    }
  }

  // Check if user has income set
  const hasIncomeSet = () => {
    return totalIncome.value > 0 && !loading.value
  }

  // Get total additional income added
  const getTotalAdditionalIncome = () => {
    if (!incomeHistory.value.length) return 0
    return incomeHistory.value
      .filter(record => record.type === 'additional')
      .reduce((sum, record) => sum + (record.amount || 0), 0)
  }

  // Cleanup listeners
  const cleanup = () => {
    if (unsubscribeIncome) {
      unsubscribeIncome()
      unsubscribeIncome = null
    }
    if (unsubscribeHistory) {
      unsubscribeHistory()
      unsubscribeHistory = null
    }
    console.log('Income listeners cleaned up')
  }

  // Watch for user changes
  watch(
    () => user?.value,
    (newUser) => {
      cleanup()
      if (newUser) {
        console.log('User changed, re-initializing income listeners')
        initIncomeListener()
        initIncomeHistoryListener()
      } else {
        resetIncome()
      }
    },
    { immediate: true }
  )

  // Cleanup on unmount
  onUnmounted(() => {
    cleanup()
  })

  return {
    // State
    totalIncome,
    loading,
    error,
    lastUpdated,
    incomeHistory,
    
    // Actions
    setInitialIncome,
    changeIncome,
    addMoreIncome,
    hasIncomeSet,
    getTotalAdditionalIncome,
    
    // Utility
    cleanup
  }
}