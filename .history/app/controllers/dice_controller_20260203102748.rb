class DiceController < ApplicationController
  # GET / -> renders index.html.erb
  def index
  end

  # GET /dice/roll?count=3
  # Returns JSON: { rolls: [1,6,3], total: 10 }
  def roll
    count = params.fetch(:count, 1).to_i
    count = 1 if count < 1
    count = [count, 100].min
    rolls = Array.new(count) { rand(1..6) }
    render json: { rolls: rolls, total: rolls.sum }
  end
end
