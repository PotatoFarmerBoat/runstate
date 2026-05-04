import { app, type Timer, type InvocationContext } from '@azure/functions';

app.timer('configPoller', {
    schedule: '0 */15 * * * *',
    handler: async (myTimer: Timer, context: InvocationContext): Promise<void> => {
        context.log('Config poll triggered at', new Date().toISOString());
        if (myTimer.scheduleStatus) {
            context.log('Next poll scheduled for', myTimer.scheduleStatus.next);
        }
        // TODO: invoke connector polling logic
    }
});
