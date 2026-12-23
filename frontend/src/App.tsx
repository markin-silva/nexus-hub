import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { RequireAuth } from './auth/RequireAuth'
import { FinanceHome } from './pages/finance/FinanceHome'
import { FinanceLayout } from './pages/finance/FinanceLayout'
import { OverviewPage } from './pages/finance/OverviewPage'
import { TransactionsPage } from './pages/finance/TransactionsPage'
import { HomePage } from './pages/HomePage'
import { LoginPage } from './pages/LoginPage'
import { SignupPage } from './pages/SignupPage'

const queryClient = new QueryClient()

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignupPage />} />
          <Route
            path="/"
            element={
              <RequireAuth>
                <HomePage />
              </RequireAuth>
            }
          />
          <Route
            path="/finance"
            element={
              <RequireAuth>
                <FinanceHome />
              </RequireAuth>
            }
          />
          {/* Prototype of the whole module on in-memory data, kept while the real one grows. */}
          <Route
            path="/finance/beta"
            element={
              <RequireAuth>
                <FinanceLayout />
              </RequireAuth>
            }
          >
            <Route index element={<OverviewPage />} />
            <Route path="transactions" element={<TransactionsPage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  )
}

export default App
