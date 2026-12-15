import { mount } from 'svelte';
import '@spellkave/ui/styles.css';
import './style.css';
import App from './App.svelte';

mount(App, { target: document.getElementById('app')! });
