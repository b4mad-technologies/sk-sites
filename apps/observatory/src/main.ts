import { mount } from 'svelte';
import '@spellkave/ui/styles.css';
import './style.css';
import App from './App.svelte';

// Keep the layout study isolated from the inspector and its connection work.
if (import.meta.env.DEV && new URLSearchParams(location.search).has('mock')) {
  void import('./mock/ObservatoryMock.svelte').then(({ default: ObservatoryMock }) => {
    mount(ObservatoryMock, { target: document.getElementById('app')! });
  });
} else {
  mount(App, { target: document.getElementById('app')! });
}
