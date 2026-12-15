import theme from '@spellkave/docs-theme';
import EvolutionObservatory from './EvolutionObservatory.vue';

export default {
  ...theme,
  enhanceApp(context) {
    theme.enhanceApp(context);
    context.app.component('EvolutionObservatory', EvolutionObservatory);
  },
};
