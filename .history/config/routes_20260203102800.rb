Rails.application.routes.draw do
  root 'dice#index'
  get 'dice/roll', to: 'dice#roll'
end
