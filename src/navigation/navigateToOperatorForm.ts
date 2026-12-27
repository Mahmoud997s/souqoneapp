import { router } from 'expo-router'
import { useAuthStore } from '../store/authStore'
import { loginRoute } from './listingRoutes'

const FORM = '/equipment/operators/add'

/** Opens the form that adds an operator, once a guest has signed in. Who has a card already is led to it by the form itself. */
export function navigateToOperatorForm(): void {
  router.push(useAuthStore.getState().isLoggedIn ? FORM : loginRoute(FORM))
}
