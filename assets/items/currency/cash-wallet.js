function createCashWallet(){
 let balance=0;
 function publish(delta,reason){dispatchEvent(new CustomEvent('game:cash-change',{detail:{balance,delta,reason}}));}
 return {
  get balance(){return balance;},
  credit(amount,reason='credit'){
   if(!Number.isSafeInteger(amount)||amount<=0||!Number.isSafeInteger(balance+amount))return false;
   balance+=amount;publish(amount,reason);return true;
  },
  spend(amount,reason='spend'){
   if(!Number.isSafeInteger(amount)||amount<=0||amount>balance)return false;
   balance-=amount;publish(-amount,reason);return true;
  },
  reset(){const previous=balance;balance=0;publish(-previous,'reset');}
 };
}
