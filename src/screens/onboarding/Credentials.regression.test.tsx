import {useEffect} from 'react';
import {render,fireEvent,screen,act} from '@testing-library/react-native';
import {ThemeProvider,useAppearance} from '@/styles/ThemeProvider';
import {Button} from '@/components/ui/Button';
import {CredentialsFields} from './components/CredentialsFields';
import {useCredentialsForm} from './useCredentialsForm';
function Form({submit,mode}:{submit:(input:{email:string;password:string})=>Promise<string|null>;mode:'light'|'dark'}){
 const form=useCredentialsForm(submit);const {setAppearance}=useAppearance();useEffect(()=>setAppearance(mode),[mode,setAppearance]);
 return <><CredentialsFields email={form.email} onChangeEmail={form.setEmail} password={form.password} onChangePassword={form.setPassword} passwordPurpose="current" validation={form.validation} error={form.error} editable={!form.isSubmitting} onSubmit={form.submit}/><Button label="Sign in" disabled={form.isSubmitting} onPress={form.submit}/></>;
}
test.each(['light','dark'] as const)('real credential controls validate required fields and recover from a rejected login in %s mode',async mode=>{
 const submit=jest.fn(async()=> 'The email or password is incorrect.');
 await render(<ThemeProvider><Form submit={submit} mode={mode}/></ThemeProvider>);
 await fireEvent.press(screen.getByRole('button',{name:'Sign in'}));expect(submit).not.toHaveBeenCalled();
 expect(screen.getByText('Enter your email address.')).toBeTruthy();
 await fireEvent.changeText(screen.getByLabelText('Email'),'  player@example.invalid  ');await fireEvent.changeText(screen.getByLabelText('Password'),'wrong-password');
 await fireEvent.press(screen.getByRole('button',{name:'Sign in'}));expect(submit).toHaveBeenCalledWith({email:'player@example.invalid',password:'wrong-password'});
 expect(screen.getByText('The email or password is incorrect.')).toBeTruthy();
 await fireEvent.changeText(screen.getByLabelText('Password'),'changed-password');expect(screen.queryByText('The email or password is incorrect.')).toBeNull();
});
test('keyboard submission and rapid repeated button presses share one in-flight authentication attempt',async()=>{
 let finish!:(value:string|null)=>void;const submit=jest.fn(()=>new Promise<string|null>(resolve=>{finish=resolve;}));
 await render(<ThemeProvider><Form submit={submit} mode="dark"/></ThemeProvider>);
 await fireEvent.changeText(screen.getByLabelText('Email'),'player@example.invalid');await fireEvent.changeText(screen.getByLabelText('Password'),'password-123');
 await act(()=>{void screen.getByLabelText('Password').props.onSubmitEditing();});await fireEvent.press(screen.getByRole('button',{name:'Sign in'}));
 expect(submit).toHaveBeenCalledTimes(1);expect(screen.getByRole('button',{name:'Sign in'}).props.accessibilityState.disabled).toBe(true);
 await act(()=>finish('Can’t connect to the server right now.'));expect(screen.getByText('Can’t connect to the server right now.')).toBeTruthy();
 expect(screen.getByRole('button',{name:'Sign in'}).props.accessibilityState.disabled).toBe(false);
});
