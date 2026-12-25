import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import './index.css'
import { BrowserRouter } from 'react-router-dom';
import CartProvider from './components/Cart/CartProvider';
import { CurrencyProvider } from './components/Public/CurrencyProvider';
import CustomerProvider from './components/Customer/CustomerProvider';

createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <CurrencyProvider><CartProvider><CustomerProvider><App /></CustomerProvider></CartProvider></CurrencyProvider>
  </BrowserRouter>,
)
