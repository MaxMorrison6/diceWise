class DiceController < ApplicationController
  # GET / -> renders index.html.erb
  def index
  end

  # GET /dice/roll?count=3
  # Returns JSON: { rolls: [1,6,3], total: 10 }
  def roll
    count = params.fetch(:count, 1).to_i
    count = 1 if count < 1
    count = [ count, 100 ].min
    rolls = Array.new(count) { rand(1..6) }
    render json: { rolls: rolls, total: rolls.sum }
  end

  # GET /dice/attack?count=5
  # Returns JSON: { attacks: [1,2,3,4,5] }
  def attack
    count = params.fetch(:count, 1).to_i
    count = 1 if count < 1
    count = [ count, 100 ].min
    attacks = Array.new(count) { rand(1..6) }
    render json: { attacks: attacks }
  end

  # POST /dice/hits
  # Body: { attacks: [1,2,3,4,5], hit_threshold: 3 }
  # Returns JSON: { attacks: [...], hits: [...] }
  def hits
    attacks = params.fetch(:attacks, [])
    hit_threshold = params.fetch(:hit_threshold, 3).to_i
    hits = attacks.select { |v| v >= hit_threshold }
    render json: { attacks: attacks, hits: hits, hit_threshold: hit_threshold }
  end

  # POST /dice/wounds
  # Body: { hits: [3,4,5], wound_threshold: 3 }
  # Returns JSON: { hits: [...], wounds: [...], saves_required: N }
  def wounds
    hits = params.fetch(:hits, [])
    wound_threshold = params.fetch(:wound_threshold, 3).to_i
    wound_rolls = Array.new(hits.length) { rand(1..6) }
    wounds = wound_rolls.select { |v| v >= wound_threshold }
    render json: { hits: hits, wound_rolls: wound_rolls, wounds: wounds, saves_required: wounds.length, wound_threshold: wound_threshold }
  end

  # POST /dice/staged_roll
  # Body: { count: 5, hit_threshold: 3, wound_threshold: 3 }
  # Returns JSON: { attacks: [...], wounds: [...], saves_required: N }
  def staged_roll
    count = params.fetch(:count, 1).to_i
    count = 1 if count < 1
    count = [ count, 100 ].min
    hit_threshold = params.fetch(:hit_threshold, 3).to_i
    wound_threshold = params.fetch(:wound_threshold, 3).to_i

    attacks = Array.new(count) { rand(1..6) }
    hits = attacks.select { |v| v >= hit_threshold }
    wound_rolls = Array.new(hits.length) { rand(1..6) }
    wounds = wound_rolls.select { |v| v >= wound_threshold }
    saves_required = wounds.length

    render json: {
      attacks: attacks,
      hits: hits,
      wound_rolls: wound_rolls,
      wounds: wounds,
      saves_required: saves_required,
      hit_threshold: hit_threshold,
      wound_threshold: wound_threshold
    }
  end
end
