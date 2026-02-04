Rails.application.routes.draw do
  devise_for :users
  root "dice#index"
  get "dice/roll", to: "dice#roll"
  get "dice/attack", to: "dice#attack"
  post "dice/hits", to: "dice#hits"
  post "dice/wounds", to: "dice#wounds"
  post "dice/staged_roll", to: "dice#staged_roll"
end
