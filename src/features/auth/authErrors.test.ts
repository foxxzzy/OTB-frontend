import {AuthApiError,AuthRetryableFetchError} from '@supabase/supabase-js';
import {getAuthErrorMessage,reportSignUpFailure} from './authErrors';

test('network failure and server-side signup failure have distinct messages',()=>{
 expect(getAuthErrorMessage(new AuthRetryableFetchError('Network request failed',0))).toBe('Can’t connect to the server right now.');
 for(const status of [500,502,503,504])expect(getAuthErrorMessage(new AuthRetryableFetchError('Database error saving new user',status))).toBe('The account service is having trouble. Please try again shortly.');
});
test('specific authentication validation and rate limits remain understandable',()=>{
 expect(getAuthErrorMessage(new AuthApiError('rate limit',429,'over_email_send_rate_limit'))).toContain('Too many attempts');
 expect(getAuthErrorMessage(new AuthApiError('invalid address',422,'email_address_invalid'))).toBe('Enter a valid email address.');
});
test('signup diagnostics contain only status, code and name, never sensitive error contents',()=>{
 const warn=jest.spyOn(console,'warn').mockImplementation(()=>{});
 try {
  reportSignUpFailure({name:'AuthRetryableFetchError',status:500,code:'unexpected_failure',message:'private@example.test secret-password',request:{password:'private-password',apikey:'private-key'}});
  expect(warn).toHaveBeenCalledWith('Supabase signup failed',{name:'AuthRetryableFetchError',status:500,code:'unexpected_failure',reason:'unclassified'});
  expect(JSON.stringify(warn.mock.calls)).not.toMatch(/private@example|secret-password|private-password|private-key/);
 } finally {warn.mockRestore();}
});
test.each([
 ['Database error saving new user','database_signup'],
 ['Error sending confirmation email','confirmation_email'],
])('signup diagnostics classify %s without logging the raw message', (message,reason)=>{
 const warn=jest.spyOn(console,'warn').mockImplementation(()=>{});
 try {
  reportSignUpFailure(new AuthRetryableFetchError(message,500));
  expect(warn).toHaveBeenCalledWith('Supabase signup failed',expect.objectContaining({status:500,reason}));
  expect(JSON.stringify(warn.mock.calls)).not.toContain(message);
 }finally{warn.mockRestore();}
});
