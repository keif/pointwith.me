import React from 'react';
import App from '@/containers/App';
import * as serviceWorker from '@/serviceWorker';
import '@/tailwind.css';
import '@/index.css';
import {startAnalytics} from '@/utils/analytics';
import {createRoot} from 'react-dom/client';

startAnalytics();

const container = document.getElementById('root');
const root = createRoot(container!); // createRoot(container!) if you use TypeScript
root.render(
    <App/>
);
// If you want your app to work offline and load faster, you can change
// unregister() to register() below. Note this comes with some pitfalls.
// Learn more about service workers: https://bit.ly/CRA-PWA
serviceWorker.unregister();
